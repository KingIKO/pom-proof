---
title: SQL joins and aggregates
module: api-and-data
order: 7
level: core
summary: Join related rows, keep rows with no match and count what the database stored.
minutes: 2
outcomes:
  - Predict which rows an inner join and a left join return.
  - Find customers with no orders and count orders per customer.
  - Use `GROUP BY` and `HAVING` to find repeated references.
useWhen:
  - You need to check a saved record or find a missing link between records.
avoidWhen:
  - One table contains all the rows the check needs.
habits:
  - habit: "Counting joined rows as if each one were a match."
    ask: "What exactly am I counting after this join?"
    why: "A left join keeps unmatched rows from the left table so you can spot missing links. To count matches, count a right table column that has a value in every matched row."
  - habit: "Using a group total to filter individual rows."
    ask: "Am I deciding what goes into the total or which totals belong in the result?"
    why: "A row filter decides which values an aggregate sees. If a condition depends on a total, filter the groups after the totals are calculated."
practiceTopics: [joins, aggregation, data-integrity, ranking, reporting]
questionTopics: [sql, test-design]
sources:
  - { label: "PostgreSQL: Joins between tables", url: "https://www.postgresql.org/docs/current/tutorial-join.html", type: primary }
  - { label: "PostgreSQL: Aggregate functions", url: "https://www.postgresql.org/docs/current/tutorial-agg.html", type: primary }
  - { label: "PostgreSQL: Aggregate functions reference", url: "https://www.postgresql.org/docs/current/functions-aggregate.html", type: primary }
---
## What it is

A join pairs rows from two tables using a rule. An aggregate, such as `COUNT`, takes a set of rows and produces one value. Use them together to check what an app stored, such as how many orders each customer has.

## How it works

Input: `customers`. Each customer has an `id`.

| id | name |
| --- | --- |
| 1 | Ada |
| 2 | Bo |

Input: `orders`. Each row has an order `id`, a `customer_id` and a receipt reference, `ref`. Here a `NULL` reference means no value was recorded.

| id | customer_id | ref |
| --- | --- | --- |
| 10 | 1 | A7 |
| 11 | 1 | A7 |
| 12 | 1 | `NULL` |
| 13 | 3 | B2 |

An `INNER JOIN` keeps only the pairs that match the `ON` rule. Here `c` and `o` are short names for the tables. Neither Bo nor order 13 has a match.

```sql
SELECT c.name, o.id
FROM customers c
INNER JOIN orders o ON c.id = o.customer_id
ORDER BY c.id, o.id;
```

Result:

| name | id |
| --- | --- |
| Ada | 10 |
| Ada | 11 |
| Ada | 12 |

A `LEFT JOIN` keeps every customer. If there is no matching order, SQL fills the order columns with `NULL`.

```sql
SELECT c.name, o.id
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
ORDER BY c.id, o.id;
```

Result:

| name | id |
| --- | --- |
| Ada | 10 |
| Ada | 11 |
| Ada | 12 |
| Bo | `NULL` |

To find only customers with no orders, put `WHERE` after the join and look for a missing order ID. Every real order has an ID in this example.

```sql
SELECT c.name
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
WHERE o.id IS NULL;
```

Result:

| name |
| --- |
| Bo |

To find orders with no customer, such as order 13, start from `orders`, left join `customers` and check for `NULL` in `customers.id`.

`GROUP BY` combines rows that share a value. `COUNT(*)` counts every joined row in each customer group, including Bo’s row with a `NULL` order ID. `COUNT(o.id)` counts only the rows where the order ID is not `NULL`, so Bo gets 0.

```sql
SELECT c.name, COUNT(*) AS joined_rows, COUNT(o.id) AS orders
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
GROUP BY c.id, c.name
ORDER BY c.id;
```

Result:

| name | joined_rows | orders |
| --- | --- | --- |
| Ada | 3 | 3 |
| Bo | 1 | 0 |

If receipt references should be unique, count orders by reference. `WHERE` removes missing references before grouping. `HAVING` keeps only groups with more than one order.

```sql
SELECT ref, COUNT(*) AS copies
FROM orders
WHERE ref IS NOT NULL
GROUP BY ref
HAVING COUNT(*) > 1;
```

Result:

| ref | copies |
| --- | --- |
| A7 | 2 |

## Why it helps

Joins and counts help you spot missing links and duplicate values in saved data.

## When not to use it

Skip a join if the check needs only one table. To find repeated receipt references, read `orders` alone. An inner join to `customers` would drop order 13, so the check would miss some orders.
