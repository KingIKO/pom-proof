---
title: Reading the interview question
module: interview-technique
order: 1
level: core
summary: Work out what the interviewer wants you to explain. Answer the situation before naming the technique.
minutes: 2
prerequisites: []
outcomes:
  - Find the concept behind a question about a situation.
  - Answer the situation first and then name the concept.
useWhen:
  - The interviewer gives you a problem to work through.
avoidWhen:
  - The interviewer asks for a definition on its own.
questionTopics: [behavioral]
sources:
  - { label: "Playwright: Page object models", url: "https://playwright.dev/docs/pom", type: primary }
  - { label: "US Office of Personnel Management: Structured interviews", url: "https://www.opm.gov/policy-data-oversight/assessment-and-selection/structured-interviews/", type: primary }
  - { label: "UK Civil Service: How behaviours are assessed", url: "https://www.gov.uk/government/publications/success-profiles/success-profiles-civil-service-behaviours", type: primary }
  - { label: "CareerOneStop: Types of interviews", url: "https://www.careeronestop.org/JobSearch/Interview/types-of-interviews.aspx", type: primary }
  - { label: "One employer’s interview guide: Panel debrief", url: "https://www.aboutamazon.com/news/workplace/amazon-interview-guide", type: primary }
  - { label: "CareerOneStop: Virtual interviews", url: "https://www.careeronestop.org/JobSearch/Interview/virtual-interviews.aspx", type: primary }
  - { label: "Harvard career services: Interviewing", url: "https://careerservices.fas.harvard.edu/resources/interviewing/", type: practitioner }
---
## What it is

A situational question gives you a problem and asks what you would do. A question about past behaviour asks what you actually did. In a structured interview, the employer uses planned questions to assess skills for the role. Those questions can ask about past behaviour, a made-up situation or both.

## How it works

Suppose the interviewer asks, “A checkout button was renamed and several tests failed. What would you check, and where would you make the fix?” Here, the locator is the rule the test uses to find the button. The question asks how you would diagnose the failure and avoid fixing the same locator in several places.

One answer you could give:

> I’d read the failure and check that the rename was intended. I’d also check whether the button still performs the same action. If the button works as expected under the new name, I’d fix the locator and rerun the affected tests. I’d keep one copy of the locator with the checkout actions in a class called a page object.

Interview formats vary by employer. A screen is a short interview that checks basic qualifications. A later round may ask more detailed questions or ask you to demonstrate a skill. One employer describes a debrief after the last interview. Its panel, the group of interviewers, meets to discuss the candidate.

For a video call, test your camera and microphone beforehand. Look at the camera so you appear to make eye contact. If you want to refer to brief notes, check the rules for your interview.

## Why it helps

An answer about the checkout failure shows what you would check before editing a test. For a question about past behaviour, a specific example helps the interviewer assess how you might handle similar work.

## When not to use it

If asked what a page object is, give the definition first. If asked about your own work, pick a real example and explain what you did.
