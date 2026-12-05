const docsRoot = 'https://github.com/Davidglx/TrialTrust/blob/main/sdks';

interface SdkExample {
  language: string;
  runtime: string;
  install: string;
  filename: string;
  run: string;
  guide: string;
  registry: string;
  registryName: string;
  code: string;
  excerpt?: string;
}

export const sdkExamples: readonly SdkExample[] = [
  {
    language: 'TypeScript',
    runtime: 'Node.js 22+',
    install: 'npm install @samuellyworld/trialtrust-sdk@0.1.0',
    filename: 'search.ts',
    run: 'npx --yes tsx search.ts',
    guide: `${docsRoot}/typescript/README.md`,
    registry: 'https://www.npmjs.com/package/@samuellyworld/trialtrust-sdk/v/0.1.0',
    registryName: 'npm',
    excerpt: `const { trials } = await client.searchTrials({
  registry: 'isrctn',
  condition: 'type 2 diabetes',
});
console.table(trials);`,
    code: `async function search() {
  const { TrialTrustClient } =
    await import('@samuellyworld/trialtrust-sdk');
  const client = new TrialTrustClient({
    baseUrl: 'http://localhost:4180/api',
    token: process.env.TRIALTRUST_API_TOKEN,
  });
  const { trials } = await client.searchTrials({
    registry: 'isrctn', condition: 'type 2 diabetes',
  });
  console.table(trials.map(({ id, title }) => ({ id, title })));
}
void search();`,
  },
  {
    language: 'Go',
    runtime: 'Go 1.23+',
    install: 'go get github.com/Davidglx/TrialTrust/sdks/go@v0.1.0',
    filename: 'main.go',
    run: 'go run .',
    guide: `${docsRoot}/go/README.md`,
    registry: 'https://pkg.go.dev/github.com/Davidglx/TrialTrust/sdks/go@v0.1.0',
    registryName: 'pkg.go.dev',
    excerpt: `page, err := client.SearchTrials(ctx, trialtrust.TrialSearch{
    Registry:  trialtrust.ISRCTN,
    Condition: "type 2 diabetes",
})
if err != nil {
    log.Fatal(err)
}
for _, trial := range page.Trials {
    fmt.Println(trial.ID, trial.Title)
}`,
    code: `package main

import (
    "context"
    "fmt"
    "log"
    "os"

    trialtrust "github.com/Davidglx/TrialTrust/sdks/go"
)

func main() {
    client, err := trialtrust.NewClient(trialtrust.Options{
        BaseURL: "http://localhost:4180/api",
        Token:   os.Getenv("TRIALTRUST_API_TOKEN"),
    })
    if err != nil {
        log.Fatal(err)
    }
    ctx := context.Background()
    page, err := client.SearchTrials(ctx, trialtrust.TrialSearch{
        Registry:  trialtrust.ISRCTN,
        Condition: "type 2 diabetes",
    })
    if err != nil {
        log.Fatal(err)
    }
    for _, trial := range page.Trials {
        fmt.Println(trial.ID, trial.Title)
    }
}`,
  },
  {
    language: 'Rust',
    runtime: 'Rust with Cargo',
    install: 'cargo add trialtrust-sdk@0.1.0',
    filename: 'src/main.rs',
    run: 'cargo run',
    guide: `${docsRoot}/rust/README.md`,
    registry: 'https://crates.io/crates/trialtrust-sdk/0.1.0',
    registryName: 'crates.io',
    excerpt: `let page = client.search_trials(&TrialSearch {
    registry: Some(TrialRegistry::Isrctn),
    condition: "type 2 diabetes",
    ..Default::default()
})?;
for trial in page.trials {
    println!("{} {}", trial.id, trial.title);
}`,
    code: `use std::error::Error;
use trialtrust_sdk::{Client, TrialRegistry, TrialSearch};

fn main() -> Result<(), Box<dyn Error>> {
    let token = std::env::var("TRIALTRUST_API_TOKEN").ok();
    let client = Client::new("http://localhost:4180/api", token.as_deref())?;
    let page = client.search_trials(&TrialSearch {
        registry: Some(TrialRegistry::Isrctn),
        condition: "type 2 diabetes",
        ..Default::default()
    })?;

    for trial in page.trials {
        println!("{} {}", trial.id, trial.title);
    }
    Ok(())
}`,
  },
];
