# Study lesson links

Status: implemented. Each item can name one written Study lesson.

## Problem

A topic can match several lessons. The topic alone cannot tell a reader which lesson explains the skill an item tests.

## Decision

An optional `lesson: <module>/<page>` belongs in question and problem frontmatter. Choose a lesson that teaches the skill the item tests. Leave the field out if no lesson fits. The build rejects missing lessons. Content tests check that the lesson lists the item's topic under `questionTopics` or `practiceTopics`.

## Alternatives considered

Matching by topic leaves several candidates and cannot distinguish which one teaches the answer.

A central map keeps the link away from the item it describes and creates another place to update when an item changes.

## Consequences

The same link can support both directions without a second authored list. Topic checks catch mismatches, and a source review checks that the lesson teaches the answer.
