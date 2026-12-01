---
title: Data integrity with constraints and transactions
module: api-and-data
order: 8
level: extended
summary: Use database rules to reject invalid rows and transactions to prevent partial writes.
minutes: 2
prerequisites: [api-and-data/sql-joins-and-aggregates]
outcomes:
  - Match a data rule to the constraint that enforces it.
  - Check that a failed order leaves no partial write.
  - Explain why rolling back a test cannot undo an app's separate commit.
useWhen:
  - You need to protect stock, balances or other data changed in several steps.
avoidWhen:
  - Test cleanup would rely on rolling back writes another connection already committed.
questionTopics: [sql]
practiceTopics: [data-integrity]
sources:
  - { label: "PostgreSQL: Constraints", url: "https://www.postgresql.org/docs/current/ddl-constraints.html", type: primary }
  - { label: "PostgreSQL: Transactions", url: "https://www.postgresql.org/docs/current/tutorial-transactions.html", type: primary }
---
## What it is

A constraint is a database rule that rejects invalid data. A transaction groups changes so the database can save them together or discard them together. `COMMIT` saves them and `ROLLBACK` discards them. A change that happens completely or not at all is called atomic.

## How it works

For a shop that records orders and adjusts stock, define the rules before testing the write.

| Rule | Constraint |
| --- | --- |
| Every order has an ID that identifies only that row. | `PRIMARY KEY` |
| Every order has a receipt reference. | `NOT NULL` |
| No two orders use the same receipt reference. | `UNIQUE` |
| An order's product must exist. | `FOREIGN KEY` with a required product ID. |
| Stock cannot fall below zero. | `CHECK` on the stock value, with `NOT NULL` to require it. |

Input: item `1` has one unit in stock and there are no orders. These tables carry the rules above.

```sql
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  stock INTEGER NOT NULL CHECK (stock >= 0)
);
CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products (id),
  ref TEXT NOT NULL UNIQUE
);
INSERT INTO products (id, stock) VALUES (1, 1);
```

In a test database, try to sell two units.

```sql
BEGIN;
INSERT INTO orders (id, product_id, ref) VALUES (42, 1, 'A7');
UPDATE products SET stock = stock - 2 WHERE id = 1;
```

Result: PostgreSQL rejects the update because stock would be negative. End the failed transaction with `ROLLBACK`.

```sql
ROLLBACK;
SELECT COUNT(*) FROM orders WHERE id = 42;
SELECT stock FROM products WHERE id = 1;
```

Result: zero orders with ID `42` and one unit still in stock.

Without `BEGIN`, PostgreSQL commits each successful statement on its own. Order `42` would remain after the update failed.

## Why it helps

A browser check can show an error without proving that the database rejected the write. Test the constraint directly on test data, then read back the affected rows after a failed operation. To check the app, send the same order through its API and run these two reads.

## When not to use it

A rollback only discards changes in its own transaction. If the app uses another connection and commits there, your test's rollback does not remove those rows. Use isolated test data and clean up those records separately.
