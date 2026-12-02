package trialtrust

import (
	"encoding/json"
	"errors"
	"slices"
	"sort"
	"strconv"
	"strings"
	"unicode/utf16"
	"unicode/utf8"
)

// canonicalJSON matches the backend's JSON.stringify encoding with recursively
// sorted object keys. Decode numbers as doubles, as the JavaScript client does.
func canonicalJSON(data []byte) ([]byte, error) {
	if !utf8.Valid(data) || hasUnpairedSurrogate(data) {
		return nil, errors.New("report contains invalid Unicode")
	}
	var value any
	if err := json.Unmarshal(data, &value); err != nil {
		return nil, err
	}
	var result strings.Builder
	writeCanonicalJSON(&result, value)
	return []byte(result.String()), nil
}

func writeCanonicalJSON(out *strings.Builder, value any) {
	switch value := value.(type) {
	case nil:
		out.WriteString("null")
	case bool:
		if value {
			out.WriteString("true")
		} else {
			out.WriteString("false")
		}
	case float64:
		if value == 0 {
			value = 0 // JSON.stringify writes negative zero as 0.
		}
		// The JSON decoder supplies finite doubles. Go's JSON encoder uses
		// the same decimal and exponent cutoffs as JSON.stringify.
		number, _ := json.Marshal(value)
		out.Write(number)
	case string:
		writeJSONString(out, value)
	case []any:
		out.WriteByte('[')
		for i, child := range value {
			if i > 0 {
				out.WriteByte(',')
			}
			writeCanonicalJSON(out, child)
		}
		out.WriteByte(']')
	case map[string]any:
		type key struct {
			name  string
			units []uint16
		}
		keys := make([]key, 0, len(value))
		for name := range value {
			keys = append(keys, key{name, utf16.Encode([]rune(name))})
		}
		sort.Slice(keys, func(i, j int) bool {
			return slices.Compare(keys[i].units, keys[j].units) < 0
		})
		out.WriteByte('{')
		for i, key := range keys {
			if i > 0 {
				out.WriteByte(',')
			}
			writeJSONString(out, key.name)
			out.WriteByte(':')
			writeCanonicalJSON(out, value[key.name])
		}
		out.WriteByte('}')
	}
}

func writeJSONString(out *strings.Builder, value string) {
	const hexDigits = "0123456789abcdef"
	out.WriteByte('"')
	start := 0
	for i := 0; i < len(value); i++ {
		b := value[i]
		if b >= 0x20 && b != '"' && b != '\\' {
			continue
		}
		out.WriteString(value[start:i])
		switch b {
		case '"', '\\':
			out.WriteByte('\\')
			out.WriteByte(b)
		case '\b':
			out.WriteString(`\b`)
		case '\t':
			out.WriteString(`\t`)
		case '\n':
			out.WriteString(`\n`)
		case '\f':
			out.WriteString(`\f`)
		case '\r':
			out.WriteString(`\r`)
		default:
			out.WriteString(`\u00`)
			out.WriteByte(hexDigits[b>>4])
			out.WriteByte(hexDigits[b&0xf])
		}
		start = i + 1
	}
	out.WriteString(value[start:])
	out.WriteByte('"')
}

// Go replaces unpaired surrogate escapes during decoding. Reject them before
// hashing so a changed code unit cannot verify as a signed replacement character.
func hasUnpairedSurrogate(data []byte) bool {
	for i := 0; i+1 < len(data); i++ {
		if data[i] != '\\' {
			continue
		}
		i++
		if data[i] != 'u' || i+4 >= len(data) {
			continue
		}
		unit, err := strconv.ParseUint(string(data[i+1:i+5]), 16, 16)
		if err != nil {
			continue
		}
		i += 4
		switch {
		case unit >= 0xdc00 && unit <= 0xdfff:
			return true
		case unit >= 0xd800 && unit <= 0xdbff:
			if i+6 >= len(data) || data[i+1] != '\\' || data[i+2] != 'u' {
				return true
			}
			low, err := strconv.ParseUint(string(data[i+3:i+7]), 16, 16)
			if err != nil || low < 0xdc00 || low > 0xdfff {
				return true
			}
			i += 6
		}
	}
	return false
}
