export class ParseonError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

export class NoParserFoundError extends ParseonError {
  constructor() {
    super("No registered parser supports this input.");
  }
}

export class DuplicateParserError extends ParseonError {
  constructor(parserId: string) {
    super(`A parser with id "${parserId}" is already registered.`);
  }
}

export class InvalidDocumentError extends ParseonError {
  constructor(message: string) {
    super(message);
  }
}
