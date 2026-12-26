# Batch and stream processing

Use BatchDocumentProcessor to process multiple inputs through one configured parser registry.

## Array-based batch

The parseMany method accepts an array and resolves with all results.

## Incremental async iterable

For large or dynamically produced collections, use parseStream. It accepts an AsyncIterable or synchronous Iterable and yields each result without retaining the complete result set.

```ts
const batch = new BatchDocumentProcessor(processor, { concurrency: 8 });

async function* discoverDocuments() {
  for await (const file of discoverFiles()) {
    yield {
      input: new Uint8Array(await readFile(file.path)),
      document: { source: file.path, mimeType: file.mimeType }
    };
  }
}

for await (const result of batch.parseStream(discoverDocuments())) {
  if (result.success) await saveParsedDocument(result.document);
  else console.error("Document failed at input", result.index, result.error);
}
```

## Behavior

- Default concurrency is 4; configure it with a positive integer.
- At most the configured number of parses run concurrently.
- Results are yielded in input order.
- Processing occurs in bounded windows. The next window is not pulled until the current window's results have been consumed, providing backpressure.
- Each result includes its zero-based input index.
- A parser failure is captured in that item's failure result. Other items continue.
- parseMany is implemented using parseStream and collects all results into an array.
- If the consumer stops iteration early, Parseon asks the source iterator to close when it supports return().
- The processor reuses the supplied DocumentProcessor; register parsers before starting.

This API streams document records, not the bytes within an individual file. File inputs are still loaded into memory before their parser runs. Apply input-size limits at the application boundary.
