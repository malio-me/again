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

## World routines, travel and emerging opportunities

Trusted `travel` targets define directed routes with time, resource, knowledge and physical-function requirements. Characters move through the same transaction as other actions. NPCs can travel toward feasible remote goals using known routes; arrival alone does not complete a goal. Social targets follow the NPC's actual location. Optional `opportunity` targets expose finite, timed opportunities to characters who know the relevant fact; NPCs dynamically consider these alongside established goals, and successful use consumes availability globally. Failed attempts do not consume it. NPCs can request independent treatment consent as preparation for a care goal.

Optional routine intervals and per-goal cooldowns use the shared clock. The trusted `nextNpcTurn` query (gateway `next-npc`, bridge `schedule`) proposes the earliest due feasible owned NPC request, without mutating state or advancing time. The caller submits that revision-bound request through the normal transaction. This is a sequential scheduling foundation, not an always-running or concurrent world simulation. Routes are evaluated leg by leg; total journey affordability and future conditions are not guaranteed. Existing campaigns need no migration. Fixed fixture values are provisional.

Local suite: 90 passing tests (14 new world routine and gateway tests). Fixed a pre-existing intermittent `flock` contention error by reserving a distinct exit code for lock conflicts.

## Professions and paid work

Optional economy records define profession-specific CP levels and titles, skill and qualification vocabularies, and finite actor/employer balances. Apprenticeship, qualification and work targets require demonstrated skills, CP, credentials and optionally reputation; successful work pays from employer funds, while an attempted examination can charge a fee even on failure. NPCs may independently pursue known professional opportunities. Qualified medical procedures can require a named professional credential, including before NPC consent is requested. All consequences share the existing action transaction, time and resource ownership. No migration or new universal rank ladder. Actual occupation catalogues, employers, contracts, production and prices remain future work; fixture calibrations are provisional.

Local suite: 103 passing tests (13 new profession tests).

## GM-led persistent world

The GM is responsible for freeform interpretation, creative expansion, natural dialogue and contextual adjudication. The engine owns mechanical feasibility, uncertainty, costs, chronology, persistent outcomes and independent actor decisions. It is a reusable foundation, not a finite catalogue or a scripted replacement for the GM. Establish new world foundations and hidden facts before revelation; do not invent a convenient outcome after an attempted action. New content must respect established continuity and native laws.

A trusted campaign setup may opt in with `emptyWorld(gmPrincipal)`, using a GM principal distinct from actor controllers. `gm-register` accepts an additive batch of entities, facts, new NPCs, targets, profession definitions and zero-balance accounts; references and native records are validated atomically through the existing engine. Each registration has a stable ID and revision. Existing entities and mechanics cannot be overwritten through registration. `gm-reveal` records narrative observations, not uncertain discoveries. Facts distinguish established information, rumours and beliefs; facts designated `resolved` cannot be directly revealed via that operation. Knowledge may also pass through normal NPC interactions. `world-view` in the trusted gateway or `inspectWorld` in the cloud bridge returns full authoring context to the GM, or only known registered facts to an authorized actor controller. Read-only queries do not spend time or consume RNG.

For freeform uncertain actions without a more specific implemented domain law, the GM can register an actor-bound, single-use contextual target and the actor can submit `attempt`. A trusted description, justified DC, knowledge and attribute prerequisites, mana/time cost and optional physical effects define the attempt; the existing resolver decides feasibility, certainty and the actual roll. Success can disclose pre-established facts. No caller-supplied roll, reward or arbitrary state patch is accepted. This generic fallback cannot replace a native power, profession, combat or social law. Narrative registration and revelation use the same revision and replay journal without advancing world time; meaningful elapsed actions use the existing mechanical resolver.

No campaign migration, final calibration or universal power-system law is implied. Dynamic registration currently creates additive content, not arbitrary revisions to canon or established actor history. New NPCs do not yet have an explicit initial historical achievement import contract, new accounts start at zero, and generic attempts do not yet model all skill/trait/situational modifiers or competing actors. New domains must extend shared owners rather than fork mechanics. Local suite: 118 passing tests (15 new registry and contextual resolution tests).

## Inventory, crafting and exchange

Optional goods records define persistent item types, recipes and owner stocks. GM registration accepts new item and recipe definitions and empty stock accounts; only newly introduced non-actor entities may bring opening stock into the world. Trusted gathering, purchase, sale and crafting targets use the shared action resolver. Gathering transfers finite source stock, purchases and sales conserve the existing coin balances, and crafting consumes recipe inputs while retaining tools. Recipes may require professional credentials and specify failure byproducts. Physical constraints, time, mana, finite uses, NPC goals and opportunities all remain authoritative. Fixed-price transfers are certain, while crafting uses the existing difficulty resolution. Actor views reveal only their own stock. No campaign migration or new currency conversion law. Prices are configured per target, not yet derived from regional supply and demand. Individual item quality, equipment effects, magical compatibility, dynamic market pricing, organisations and longer production chains remain open.

Local suite: 129 passing tests (11 new goods tests).

## Organisations and collective objectives

GM registration accepts new organisations linked to persistent world entities and existing economic accounts. New NPC founders can establish institution-specific roles, entry policy, permissions and collective objectives; existing actors join by action rather than authoring fiat. Membership and optional credentials gate affiliated work, training and other activities. Successful affiliated actions advance a bounded shared objective and institution-local standing. Authorised managers can appoint subordinate existing members, while authorised treasury holders can withdraw bounded sums; contributions and withdrawals use the existing currency ledger. NPC goals and timed opportunities support all institutional actions. Member views expose their own memberships, not private rosters or treasury balances. Membership roles, permissions and target amounts are configurable; no universal guild ladder. Closed recruitment, negotiated appointments, leadership succession, former-member reputation, inter-faction diplomacy and dynamic objective creation within existing institutions remain future work. The last manager cannot resign in this initial model. No campaign migration.

Local suite: 141 passing tests (12 new organisation tests).

## Institutional politics and succession

Political targets allow authorised institutional managers to propose bilateral treaties, accept or refuse another institution's offer, terminate agreements, declare or end directional rivalries, and create new collective objectives. Treaties have immutable terms and independent ratification; explicit access gates depend on an active treaty. A truce clears the parties' rivalries. Voluntary succession uses a nomination and separate acceptance by the proposed successor, rechecking roles and credentials at the moment of transfer. The same actor action resolver handles time, mana, feasibility, NPC goals, opportunities, and replay. The GM can introduce political targets dynamically and attach new tasks to established objectives without adding code. Political values are not a universal political rank law. This is not yet a complete noble succession model: birth order, legitimacy, legal disputes, elections, and coercive transfers remain open. Treaty terms beyond explicit access gates remain narrative; war simulation and economic treaty clauses are not implemented. No campaign migration.

## Families, genealogy and hereditary continuity

GM registration supports family entities and additive genealogy records for new and existing characters, including multiple house affiliations, biological parent links, birth order and setting-specific legitimacy labels. Cycles and missing references are rejected. Genealogy is disclosed through established knowledge facts, independently of institutional membership or hidden developmental records. New descendants can receive dormant constitutions from matching parental traits under explicit family-specific certain-transmission laws; acquired traits do not transmit, and governed traits cannot be preseeded on new descendants. Native awakening and competence requirements still apply. Existing characters gain no mechanical power from biographical registration. Family-only activities and optional family-linked institution succession rules use the same action planner; descent and legitimacy can restrict nominations, acceptance and appointments to managerial roles. Family resources remain under the existing institutional treasury, not duplicated into a second ledger. Birth order is recorded but not a universal succession rule. This is not yet a birth, marriage, mortality, estate settlement, probabilistic inheritance or complete cultural succession simulator. Certain transmission is an opt-in provisional native-law interface, not universal heredity canon. No campaign migration.

Local suite: 162 passing tests (11 new family tests).

## Character lifecycles and personal estates

Optional lifecycle registration establishes age at the current shared clock; age advances with ordinary actions and freezes at death. A trusted physical consequence may explicitly be fatal when it reduces HP to zero. Zero HP alone remains incapacitation. Both player and NPC mortality use the same transaction; deceased characters cannot act or receive ordinary treatment, and their identity, history, genealogy, achievements and possessions remain persistent. A voluntary will action designates one beneficiary; a subsequent inheritance action by that beneficiary transfers personal coins and item stock once, without transferring professional competence or institutional treasury funds. Existing nominations can still be accepted after the outgoing leader dies, but new appointments or nominations cannot target deceased characters. The GM can introduce lifecycle and estate targets through registration, without setting death or settlement by authoring fiat. This is a provisional single-beneficiary estate foundation, not a universal inheritance law. No automatic ageing deaths, birth events, marriage, alternate heirs, contested estates, resurrection, divine transitions or unplanned postmortem leadership succession are implemented. Unclaimed estates and vacant leadership remain persistent until a future lawful resolution. No campaign migration.

Local suite: 174 passing tests (12 new lifecycle tests).

## Linked mortal and divine identities

Traditional divine NPCs can be registered with no mortal predecessor. A trusted ascension target instead creates a separate divine actor only after a matching native capability demonstration and an explicit living or postmortem transition action. Ordinary death and incapacitation confer no divinity. Both identities use the same clock and transaction journal, with explicit actor selection, the same authorized controller for linked identities, separate health, knowledge, mana and a distinct zero-initialized DP record. Mortal history, estates and achievements remain intact. NPC ascension uses its own goal selection; the new divine NPC inherits personality, not goals, memory or relationships, and can participate in the existing scheduler. The GM cannot register an ascended link directly. This is an identity and transition foundation, not the native Divine Firmament progression, patronage economy, or randomized Sea of Souls discovery. Ascension proof, vessel HP, baseline attributes and zero initial DP are provisional; no universal ascension law, soul survival guarantee, automatic DP income, or cross-perspective knowledge transfer is imposed. No campaign migration.

Local suite: 184 passing tests (10 new divine identity tests).

## Experienced character foundations

New NPCs can enter the world with a GM-established dated biography, historical profession records, prior native demonstrations and ordinary membership in existing institutions. A biography uses actor-linked established facts and age-relative chronology, even for events before campaign time zero. Career and capability initialization requires a known source event; proof definitions match the existing native challenge owner and respect competence, ordered prerequisites and expressed trait requirements. Historical evidence is marked separately from performed actions: initialization never pretends to roll, spend time, pay wages or replay past events. Existing characters cannot receive mechanical achievements by historical registration. Historical memberships respect credentials and cannot grant privileged authority, which still requires live appointment or succession. Current career, membership and capability records remain the shared authoritative owners, and former membership history persists. The GM sees complete biographies; actor projections expose known facts only. No new coins or possessions are granted through this mechanism. Historical calibration, full power-system-specific laws, generated starting wealth, complex history and privileged historical posts remain outstanding. No campaign migration.

Local suite: 196 passing tests (12 new character history tests).
