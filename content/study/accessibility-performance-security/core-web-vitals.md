---
title: Core Web Vitals
module: accessibility-performance-security
order: 3
level: extended
summary: Check loading, responsiveness and visual stability using Google's three page metrics. Judge a page against them using real visits.
minutes: 2
outcomes:
  - Name each metric, what it measures and its good threshold.
  - Tell what a controlled test can diagnose and what only real visits can show.
useWhen:
  - You want to know how real visitors experience a page release.
avoidWhen:
  - You would call the release good based on one simulated visit.
whatChanged:
  checked: 2026-12-01
  items:
    - Interaction to Next Paint replaced First Input Delay as a Core Web Vital in 2024.
sources:
  - { label: "Google web.dev: Web Vitals", url: "https://web.dev/articles/vitals", type: primary }
  - { label: "Google web.dev: Largest Contentful Paint", url: "https://web.dev/articles/lcp", type: primary }
  - { label: "Google web.dev: Interaction to Next Paint", url: "https://web.dev/articles/inp", type: primary }
  - { label: "Google web.dev: Cumulative Layout Shift", url: "https://web.dev/articles/cls", type: primary }
---
## What it is

You need to tell whether a ticket page feels slow or shifts while people use it. Google's Core Web Vitals measure loading, responsiveness and visual stability.

| Metric | What it measures | Good |
| --- | --- | --- |
| Largest Contentful Paint (LCP) | Time from navigation until the largest visible image, text block or video appears | 2.5 seconds or less |
| Interaction to Next Paint (INP) | INP measures the time from a click, tap or key press to the next screen update. The score is the visit's slowest, ignoring one outlier per 50 interactions. | 200 milliseconds or less |
| Cumulative Layout Shift (CLS) | A score for the worst burst of unexpected movement | 0.1 or less |

## How it works

Use field data, which comes from real visits. Look at the 75th percentile of page loads for each metric. Roughly three quarters of the recorded values are at or below that point. Check mobile and desktop separately. All metrics must meet their good thresholds for the page to pass the Core Web Vitals assessment for that device group.

Say the ticket page's mobile results at the 75th percentile are:

- LCP: 2.3 seconds. It meets the good threshold.
- INP: 240 milliseconds. It misses the good threshold.
- CLS: 0.08. It meets the good threshold.

The mobile assessment misses the good thresholds because of INP. Start by looking at interactions such as choosing a seat.

## Why it helps

The numbers tell you which part of the experience needs work. A quick first view says little about whether the page responds when someone taps a seat. Track the same metrics after a release to see what changed for real visitors.

## When not to use it

Use a lab run, a test in controlled conditions, to diagnose a slow page. It can measure LCP and CLS. Lab tools typically only load the page, so their CLS can be lower than visitors get.

A Lighthouse run without user input cannot measure INP. It reports Total Blocking Time, which can point to responsiveness problems. Improving that number may help INP, but check field data to see whether it did.
