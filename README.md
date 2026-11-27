# Elyndra

Persistent fantasy RPG engine. Run `node --test *.test.mjs` (Node.js 22+, Linux for local transaction locking).

## C-01 living actor and developmental actions

- Optional living actors retain shared HP, structural injuries, lineage and grouped potential without migrating legacy saves.
- The provisional `guided-practice-v1` law records earned competence, optionally bounds rewards per actor and target, and gates advanced practice on demonstrated capabilities and expressed constitutions.
- Trusted `nativeChallenge` targets define `demonstrate` and `awaken` actions, discipline-specific prerequisites, costs, time and difficulty. CP alone does not grant a demonstrated capability; awakening requires applicable evidence and a dormant compatible constitution.
- Evidence, competence and observed awakening are persistent and visible only to the authorised actor controller; hidden potential and undiscovered traits remain private. The same transaction handles RNG, resources, chronology and replay.
- Certain challenges do not roll; infeasible actions do not commit. No speculative resolution during cloud reconciliation when the request is absent.

This is an executable developmental foundation, not final native power-system balancing. Target requirements and aptitude coefficients are provisional; inheritance generation, distinct native discipline laws, injury treatment, independent NPC agency and full advancement remain open. No existing campaign was migrated and no requirements were closed.

Local suite: 53 passing tests, including 10 new development trajectory tests.

## Shared physical health

Trusted targets may declare physical function requirements and distinct success/failure damage or injury consequences. Injury function blocks are local to the actor and remain after HP recovery. Finite-use rest and treatment targets resolve through the existing action transaction, with separate HP and injury effects, explicit costs and elapsed time. Zero HP means incapacitated in this candidate, not a final death rule. Treatment of another actor requires the same controller and location; independent NPC consent and medical qualifications remain future work. Target-configured effects are provisional; no general combat or healing balance has been frozen.

Local suite: 63 passing tests (10 new physical-health tests).

## Independent NPC decisions and interaction

Optional private `actor.agency` records hold personality, directional relationships, goals, remembered events, knowledge-sharing boundaries and treatment preferences. A distinct trusted controller issues `npc-turn` with the NPC's own ID as target; the NPC ranks its configured goals and chooses a feasible action through the same planner used by player actions. The caller cannot prescribe the NPC's action. Goals may require known facts, and completed one-shot goals are persisted. The engine serializes these turns with normal action costs and chronology; no hidden background time or second simulation is introduced.

`interact` resolves trusted greeting and knowledge-request targets using the recipient's own personality, relationship and actual knowledge. The result exposes only observable responses. `request-care` produces an independent, remembered acceptance or refusal; accepted consent is limited to the named provider and care target, expires on the shared clock and is consumed on treatment. Refusal does not change health or spend supplies. Legacy co-controlled care remains supported; involuntary/emergency care and patient-initiated requests to player characters are not implemented. Medical qualifications, dynamic goal generation, movement and a world-wide scheduler are future work. The score ranges, weights and relationship changes are provisional, not final social balance.

Local suite: 76 passing tests (13 new NPC agency tests).
