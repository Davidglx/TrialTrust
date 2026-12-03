#!/bin/sh
set -eu

AGENT_UPSTREAM_HOST=${AGENT_UPSTREAM_HOST:-agents}
case "$AGENT_UPSTREAM_HOST" in
    -* | *- | *[!a-z0-9-]*)
        echo 'AGENT_UPSTREAM_HOST must be an internal service hostname' >&2
        exit 1
        ;;
esac

TRIALTRUST_DNS_RESOLVERS=$(awk '
    $1 == "nameserver" {
        if ($2 ~ /:/) printf "[%s] ", $2
        else printf "%s ", $2
    }
' /etc/resolv.conf)
: "${TRIALTRUST_DNS_RESOLVERS:?No DNS resolvers in /etc/resolv.conf}"
export AGENT_UPSTREAM_HOST TRIALTRUST_DNS_RESOLVERS
envsubst '$AGENT_UPSTREAM_HOST $TRIALTRUST_DNS_RESOLVERS' \
    < /etc/nginx/trialtrust.conf.template > /tmp/trialtrust.conf
