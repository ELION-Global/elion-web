# ELION Growth Strategy: the crew

How ELION grows from one person into a crew of people around the world, each owning
real work on the same mission. Approved December 2026. The site's Join page
(`/work`) is built from this document: stations and seats live in `src/content/crew.ts`,
and the plain-language first missions in `src/content/missions.ts`.

**Design rule for everything visitors see:** people of every age join, from school
students to senior professors. Lead with one clear question and one action, use
everyday words, show instead of tell, and never make people hunt or read a wall of text.
The station structure below is how the crew organises work; visitors never need to
learn it.

## 1. The honest starting point

As of December 2026 ELION is one maintainer, one merged outside contribution, one
other person who has said hello, and a handful of visitors a week. Every decision below follows from that. The first goal is not
traffic; it is **ten people, each owning a part of the same mission, who know each other
by name**. Ten people who care, held together well, can do more than a thousand who
visited once.

## 2. The spine: one mission everyone serves

People feel they are on a space project when their work feeds something real that the
whole crew ships, not when a website has a space theme.

- **Today the spine is orbital correctness:** the SGP4 verification harness, the
  conformance report on open SGP4 libraries, and Live Sky. It is real: other people's
  satellite software can change because of it. That is the story we tell: *your work can
  fix a bug in software that tracks real satellites.*
- **Later, the reference mission model:** an executable, checkable spacecraft model
  built from verified tools. It becomes the shared spine once there are enough people
  (stage 2). It is not an announced mission.

## 3. Stations

Stations are the open-source equivalent of a company's departments, named the way a
mission control room names its consoles.

| Code | Station | Replaces | Works on | Status |
|---|---|---|---|---|
| FDO | Flight Dynamics | Core engineering | Harness, conformance testing, orbital checks | Forming |
| GND | Ground Segment | Software and web | Website, Mission Console, Live Sky, SatNOGS integration | Forming |
| COM | Mission Communications | Marketing | True stories of real work, translations, outreach | Forming |
| DSN | Mission Design | Design | Interfaces, diagrams, mission visuals and patches | Planned (stage 1) |
| OPS | Mission Operations | Community and people | Onboarding, triage, the 48-hour first response | Planned (stage 1) |
| SYS | Spacecraft Systems | Hardware engineering | The reference mission model | Planned (stage 2) |

**The rule:** a station is *active* only when two people are doing its work. Until then
it is *forming* (first crew wanted, starter tasks published) or *planned*. An empty
department presented as a team looks like an empty room; an honest "first crew wanted"
is an invitation.

Work is assigned to a station with a GitHub label (`team: flight-dynamics`, and so on),
set by maintainers.

## 4. The founding crew: ten seats

Ten specific roles, filled one person at a time. A seat shows a name only after that
person agrees to be listed.

| Seat | Station | Role |
|---|---|---|
| 01 | FDO | Astrodynamics engineer: conformance |
| 02 | FDO | Test and CI engineer |
| 03 | FDO | Numerical methods engineer |
| 04 | GND | 3D and web engineer: Live Sky |
| 05 | GND | Browser SGP4 engineer |
| 06 | GND | Ground station integration engineer |
| 07 | COM | Technical writer and storyteller |
| 08 | COM | Languages lead |
| 09 | DSN | Visual and interface designer |
| 10 | OPS | Crew steward |

### How we find, reach and hold each person

A team is people who know each other. Each of the ten gets a real conversation.

**Finding them**

- People whose code we have helped: when the conformance report finds something in a
  library, its maintainers meet ELION through useful, respectful work.
- The communities where these people already are: the Orekit forum, the Libre Space
  Foundation / SatNOGS community forum, Space Exploration Stack Exchange, The Orbital
  Index newsletter, student satellite teams and university space societies on every
  continent.
- Anyone who opens the contributor form or comments on a task.

**The first message**

Personal, specific and honest, never a template blast. Say what you noticed about their
work, what ELION is (and is not yet), which seat or task fits them and why, and that it
is fine to say no. An example (adapt every detail; never send it unchanged):

> Hi Ana, I read your fix to the time conversion in your propagator, the way you tested
> it against the reference file is exactly how we work. ELION is a small, volunteer,
> open engineering effort; we're building a harness that checks SGP4 code against the
> official test set, and I think you'd be the right person for our conformance seat. It
> isn't paid, and it's early: [say honestly how many of us there are]. If it interests you, I'd love to talk
> for twenty minutes, whenever suits you. If not, thank you for the work you've already
> shared with everyone.

**Holding them**

- A first call: listen first. Ask what they want to learn and build.
- Pair on their first task: someone reviews within 48 hours and helps them get it merged.
- A short check-in every week or two while they are new: how is it going, what is
  blocking you, what do you need.
- Celebrate in public what they shipped (with their agreement), in the mission log and
  the release credits.
- Respect their time and their life: no pressure, and an easy way to step back and return.

## 5. The daily feel of a mission

The crew is spread across time zones, so everything works without meetings.

- **Recently finished:** generated automatically from merged work, in plain words, so
  the project visibly moves (on `/work`, refreshed every six hours).
- **Mission clock:** mission day 1 is 21 August 2026, the day ELION-Global was created.
- **Weekly status:** one written page: what shipped, what is blocked, what is next.
- **Reviews in the style of spacecraft design reviews:** written, with checklists, for
  anything significant.
- **Releases as launches:** each release is a named event with credits.
- **Follow-the-sun handoffs:** write work up so the next person can continue while you
  sleep.

## 6. From visitor to steward

1. Find a task within 30 minutes. Every station has starter tasks, not only code.
2. First contribution merged within a week, helped by the 48-hour first response.
3. Own something within a month: a check, a page, a translation set.
4. Become a steward after that, with merge rights. This is also how the bus factor of
   one is fixed.

## 7. Recognition without ranking

- Release credits, like film credits, generated from git history.
- A mission patch for each milestone, carrying the names of the people who did the work.
- Profiles that show a person's own work. No counts, points or comparisons, ever.

## 8. International by design, belonging to no country

- Any-language policy: write issues and pull requests in your own language; we
  translate on read.
- A light website that works on slow connections and inexpensive phones.
- Local circles organised by language, not by country.
- University partnerships on every continent: thesis students doing real ELION work.

## 9. One live place to talk

Issues and discussions are too slow to feel like a crew. ELION needs one chat space,
chosen once: Discord (reach), Matrix (open and neutral) or Zulip (threaded, written
work). Decision pending.

## 10. Stages, gated by people, not dates

| Stage | Trigger | What opens |
|---|---|---|
| 0 | Now | Three forming stations, founding seats, mission log, starter tasks |
| 1 | About 10 active contributors | Stewards for each active station; Design and Operations open |
| 2 | About 30 | Reference mission model; Spacecraft Systems opens; university theses |
| 3 | About 100 | Fiscal host, grants, regular releases, local circles |

## 11. What we measure, never published as rankings

- Weekly active contributors
- Time to first response
- Time to first merged contribution
- How many people return after their first contribution
- How many people can merge

## 12. The bottleneck

Every station needs a person who answers. Until stewards exist, that is the maintainer.
The first milestone that matters is **two more people with merge rights**, before any
traffic target.
