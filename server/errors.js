// ব্যবহারকারীকে বলার মতো ভুল। code ধরে সাইট নিজের ভাষায় লেখা দেখায় (src/store/errors.js)।
export class Oops extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}
