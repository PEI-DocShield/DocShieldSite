---
title: "Meeting 12 - What to talk about on checkpoint"
---

# Meeting 12 - What to talk about on checkpoint
- **Date**: 23 november, 2026
- **Duration**: 40min

### Topics Discussed
- What to talk about changes in architecture/backend:
    - Logic of PII detection and anonymization has passed to the frontend for the user without login
    - This logic will be on the backend for the user with login, because they can have multiple files and more heavy anonymization techniques. Plus, they will have pseudoanonymization
    - Point of situation: if we are where we wanted to be or not
- What to talk about DevOps:
    - We need to change the logic behind the containers because of the change of architecture
    - We still need to make a CI/CD
    - We still need to make diferent ambients (dev, prod)
- What to talk about frontend (what the user sees):
    - Now for the user without login, we need to take out the toolbox
    - We are advanced in this: already started doing the frontend for the next semester
- More:
    - We will be making extensions for google and firefox

### Goals for next week
- Change architecture accordingly to the changes
- Integrate PII detection on frontend (in Typescript)

### Who participated
- Everyone, except Bernardo (sick)