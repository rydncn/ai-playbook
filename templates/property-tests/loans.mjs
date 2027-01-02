// A loan to practise on: a deposit is held from approval until the loan ends, then given back once.
export class Library {
  balance = 100;
  held = 0;
  status = "none";
  #move(from, to) {
    if (!from.includes(this.status)) throw new Error("refused");
    this.status = to;
  }
  request() {
    this.#move(["none", "returned", "cancelled"], "requested");
  }
  approve() {
    this.#move(["requested"], "approved");
    this.balance -= 10;
    this.held += 10;
  }
  collect() {
    this.#move(["approved"], "collected");
  }
  cancel() {
    const had = this.status === "approved";
    this.#move(["requested", "approved"], "cancelled");
    if (had) {
      this.balance += 10;
      this.held -= 10;
    }
  }
  return() {
    this.#move(["collected"], "returned");
    this.balance += 10;
    this.held -= 10;
  }
}
