export class ESToolkitUnpluginError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ESToolkitUnpluginError';
    // Bundlers print the stack, which would only point into this plugin.
    // Farm crashes without the message when the stack is not a string.
    this.stack = '';
  }
}
