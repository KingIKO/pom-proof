---
title: Reading the interview question
module: interview-technique
order: 1
level: core
summary: Answer the situation before naming the technique. Know what to expect in different rounds and how to prepare for a video call.
minutes: 3
prerequisites: []
outcomes:
  - Find the concept behind a question about a situation.
  - Answer the situation first and then name the concept.
useWhen:
  - The interviewer gives you a problem to work through.
avoidWhen:
  - The interviewer asks for a definition on its own.
mistakes:
  - mistake: Give only a definition in response to a situational question.
    instead: State the first action you would take in that situation. Explain why it fits the problem before naming the technique.
questionTopics: [flaky-tests, behavioral]
sources:
  - { label: "Playwright: Page object models", url: "https://playwright.dev/docs/pom", type: primary }
  - { label: "US Office of Personnel Management: Structured interviews", url: "https://www.opm.gov/policy-data-oversight/assessment-and-selection/structured-interviews/", type: primary }
  - { label: "UK Civil Service: How behaviours are assessed", url: "https://www.gov.uk/government/publications/success-profiles/success-profiles-civil-service-behaviours", type: primary }
  - { label: "CareerOneStop: Types of interviews", url: "https://www.careeronestop.org/JobSearch/Interview/types-of-interviews.aspx", type: primary }
  - { label: "Amazon: Interview process guide (one employer)", url: "https://www.aboutamazon.com/news/workplace/amazon-interview-guide", type: primary }
  - { label: "CareerOneStop: Virtual interviews", url: "https://www.careeronestop.org/JobSearch/Interview/virtual-interviews.aspx", type: primary }
  - { label: "Harvard career services: Interviewing", url: "https://careerservices.fas.harvard.edu/resources/interviewing/", type: practitioner }
---
## What it is

A situational question gives you a problem and asks what you would do. A question about past behaviour asks what you actually did. A structured interview uses planned questions to assess skills for the role and can ask either kind or both.

US and UK government guidance describes both kinds of question. For each main topic, prepare a real example and a clear definition.

## How it works

Suppose the interviewer asks, “A checkout button was renamed and several tests failed. What would you check, and where would you make the fix?” A locator is the rule a test uses to find a control such as a button. A page object is a class that keeps a page’s locators and actions together.

Example answer:

> I’d read the failure and check whether the rename was intended. If it wasn’t, I’d report a bug and leave the tests alone. If it was, I’d check that the button still performs the same action. If it does, I’d move the locator into a page object, fix it there and rerun the affected tests. The next rename would need one locator edit.

To find the concept, ask what problem the interviewer wants you to prevent. Checking the failure answers the situation. Avoiding the same locator edit in several tests points to the concept: a page object. Say what you’d do first, then name the concept.

Interview formats vary by employer. A screen is a short phone or video interview that checks basic qualifications. Be ready to link your experience to the job. A later round may ask more detailed questions or ask you to demonstrate a skill, such as writing code.

One employer describes a debrief, a meeting where the interviewers discuss the candidate after the last interview.

For a video call, test your camera and microphone beforehand. If the camera is away from the interviewer’s face on your screen, looking at the face can seem like looking away. Look at the camera instead. CareerOneStop, a US government-sponsored site, says brief notes are fine. Follow the employer’s rules if they differ.

## Why it helps

Your first checks show the interviewer how you’d tell a product bug from a test that needs updating. For a question about past behaviour, a specific example helps the interviewer assess how you might handle similar work.

## When not to use it

If asked what a page object is, give the definition first. If asked about your own work, pick a real example and explain what you did.
