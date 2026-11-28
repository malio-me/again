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

## Playtest feedback: player identity and civil time

An optional player persona stores established traits, speech style, known biography and a choice of manual or mundane conversational delegation. It is separate from NPC agency: the scheduler cannot act for the player. Initial persona registration is additive; subsequent `persona-reflect` requests require the player's controller, an established known fact, and explicit narrative profile changes. Reflection retains prior profiles without granting attributes, resources, skills or time. The GM should adapt the wording of player speech without changing its intended meaning, continue ordinary greetings, introductions and small talk using known character history, and return control at meaningful choices, commitments, risks, relationship decisions or resource expenditure. Delegation does not authorize new mechanical actions, invented outcomes, or disclosure of hidden information. Dialogue generation belongs to the GM; the engine persists the profile and enforces mechanical ownership, not semantic speech interpretation.

Optional civil calendars define named weekdays, variable-length months, seasons, era and an epoch mapped to the existing seconds clock. A `common` calendar supplies the default date projection; additional named calendars can represent other cultures. Targets may use recurring `calendarWindow` weekday/month filters and a same-day opening interval; the entire action must fit, and NPC selection uses the same gate. Calendar definitions and persona initialization are GM-registered, with no migration of existing campaigns. Fixed 24-hour days and repeating years are provisional; leap years, automatic festivals, region selection, historical era changes and overnight intervals are not implemented. Calendar examples are test content, not canon.

Local suite: 205 passing tests (9 new immersion tests).

## Phase D: native martial foundation

The optional martial law is distinct from guided practice: five body conditioning tracks require successful conditioning and explicit demonstrated capability before Vital Awakening. Law-specific proofs can increase shared HP capacity while preserving existing injuries and health deficit. Awakening opens an initially empty Vital Force reserve; successful circulation replenishes it, while pathway opening and reinforcement consume it even on failure. Configurable acyclic pathway anatomy grows reserve capacity without granting free replenishment. Expressed native constitutions may improve conditioning/control/capacity and unlock unique pathways; dormant traits require native awakening, and can be inherited through the existing family owner. Native capability gates can restrict other activities without replacing their mechanical owners. NPCs use the same planner, chronology and scheduler; ordinary physical failure effects still apply. Potential is assigned once per correlated discipline group or drawn deterministically during explicit enrollment; assessment discloses the grade. The provisional F–SS profile weights and learning/control values are native martial calibration, not universal rank ceilings. Existing groups cannot be rerolled. GM registration introduces new anatomy and targets, not live accomplishments. Existing saves need no migration. Recovered source designs disagree on meridian counts and martial ladders; this package deliberately does not canonize either. Full meridian/gate/dantian anatomy, later realms, techniques, natural resources, combat scaling, and nonmartial laws are unfinished; training benchmarks, HP gains and reserve numbers are configurable test values.

Local suite: 218 passing tests (13 new martial tests).

## Martial depth and techniques

Optional native depth definitions require opened pathways to be refined to configured benchmarks before Dantian Sea formation. Condensation spends Vital Force and increases reserve capacity without replenishing it. New martial techniques can be GM-registered against existing laws, with pathway, optional Dantian Sea and knowledge prerequisites. Study and a separate successful demonstration establish usable technique mastery. A declared compatible contextual application spends the technique's Vital Force and modifies the existing resolver, including on failure; it cannot bypass physical injury, knowledge, location or other feasibility gates. This supports projection as an actual contextual capability, not yet damage to opponents, automatic aura protection, conceptual intent, or combat scaling. The configured benchmarks, reserve gains and modifiers are provisional. The exact canonical meridian count and later realm structure remain unresolved. No campaign migration.

Local suite: 226 passing tests (8 new martial depth tests).

## Martial manifestations and physique integration

Additive `martialHigh` definitions extend existing martial laws with proven Qi Armour, temporary charged aura, a named intent domain and integrated physique. Dantian Sea and demonstrated techniques gate these capabilities. Raising an aura spends Vital Force and creates a finite timed shield; explicitly classified ordinary kinetic/environmental damage consumes its charge, prevents injuries only when fully absorbed, and cannot shield martial training backlash, magical or spiritual damage. Intent uses a separate demonstrated technique and pays native force for compatible contextual actions. Physique integration optionally requires an expressed native constitution, increases shared HP capacity without erasing damage or injuries, and expands Vital Force capacity without filling it. The existing NPC planner and transaction own all actions. One manifestation configuration per martial law, finite shield charges, duration, modifiers and health/reserve gains are provisional. Direct spirit attacks, armour penetration against opponents, higher realm laws, comprehensive physique variations and full combat integration remain unfinished. No campaign migration.

Local suite: 234 passing tests (8 new manifestation tests).

## Expanded martial design reconciliation (MC-01)

The recovered expanded design uses 24 Martial Realms and 216 meridians, 360 Vital Gates and three dantian, not the original 108-gate ladder. See `records/NATIVE-DESIGNS.md` for provenance, the recovered native system counts and remaining source gaps. Optional `mc01` laws require all conventional grouped slots, explicit connectivity and configured network and chamber requirements. Distinct paid gate opening, network proof, chamber formation, Vital Sea, condensation and core transitions extend the existing martial owner. Derived realm and anatomy projections and realm-specific access gates cover realms 1–13; all 24 names are preserved, but no rank 14–24 is awarded by prototype manifestations. Old laws and existing campaign states remain valid without migration. Exact original thresholds and connectivity are not recovered; the small test milestones and new integration rules are provisional, not final canonical values.

Local suite: 242 passing tests (8 new MC-01 reconciliation tests).

## MC-01 embodied advancement: Realms 14–18

The recovered MC-01 benchmark ranges now inform explicit conventional meridian and Vital Gate requirements for Physique Integration, Golden Body, External Force, Martial Intent and Intent Manifestation. The optional embodiment configuration uses the recovered lower bounds and requires the middle chamber, plus the upper chamber for intent. Physique integration grows shared HP and reserve without erasing injury or refilling force. Golden Body absorbs a configured bounded amount of classified kinetic damage per effect, not magical damage or training backlash. Each of the three external/intent capabilities requires separate technique mastery and a paid advancement action; compatible applications use the existing technique transaction, with native expenditure on failure as well. Legacy prototype manifestations remain usable on their original laws but cannot stack with the new embodiment profile. No existing campaign is migrated. Reference ranges for realms 19–23 are retained, but these and realm 24 remain unimplemented. See the recovered design record for provenance and open calibration. Exact per-path anatomy, physiological scaling and direct opposed combat remain outstanding.

Local suite: 250 passing tests (8 new embodiment tests).

## MC-01 apex advancement: Realms 19–24

An optional apex profile extends embodiment with six separately mastered and demonstrated capabilities. Recovered anatomy minima gate realms 19–23. Martial Domain activation consumes Vital Force and creates a timed, location-bound field; domain and sovereignty applications require the field for the entire action. Martial Soul provides bounded spiritual damage resistance. Heavenly and Primordial Physique increase shared HP capacity and reserve while preserving injuries and resource deficits. Worldborne Body requires an established realm and reduces environmental damage only there. Primordial Physique requires complete conventional meridian refinement as a provisional reconstruction, not a recovered benchmark. These are executable advancement foundations, not complete high-realm personal laws, spiritual identity, realm construction, or opposed combat. No campaign migration.

Local suite: 258 passing tests (8 new apex tests).

## MC-01 aptitude families, functional anatomy and constitution gifts

Optional aptitude profiles store five correlated native family grades in the existing private living-actor potential owner, derived once from the broad martial grade and a focus, chosen explicitly at initialization or drawn with the saved RNG. Assessment exposes the grades. Different families govern conditioning, opening and integration of anatomy, circulation and refinement, adaptation and technique practice. No grade gates a realm. Functional anatomy definitions require specified open structures and refinement, can enhance circulation and gate compatible activities without adding a second action owner. Expressed native constitutions can grant paid additional chambers or timed shared HP regeneration; extra trait-gated pathways remain outside conventional realm counts. Test configurations demonstrate the Nine Heavenly Dantian Constitution, Eternal Phoenix Marrow and Thousandfold Heavenly Meridian Body. Gifts consume Vital Force, require their own prerequisites and cannot be used by ordinary actors. All examples use provisional values, not recovered complete Supreme specifications. Birth apparitions, further Supreme gifts, precise canonical individual anatomy, physical scaling and combat are outstanding. No campaign migration.

Local suite: 268 passing tests (10 new identity tests).

## Supreme birth, probabilistic inheritance and structural integrity

Family-specific laws can use a certain transmission or an integer chance in basis points (1–9999). Eligible identical parental laws produce one draw per constitution per child, with conflicting grants rejected; dormant inherited traits are still separate from expressed capabilities. The existing campaign RNG and GM transaction own the draw and replay. Additive `supremeInheritances` definitions classify innate constitutions across native systems, and `birthRegions` assign disjoint established regions to location IDs. Introducing a classified innate Supreme newborn (age zero) immediately records a nature-specific apparition at the current world time and grants the anonymous regional fact to extant eligible witnesses. Private birth provenance is GM-only. Older historical actors and acquired traits do not emit birth apparitions. A classified innate actor introduced through GM registration requires a lifecycle record; a newborn requires regional visibility. This is a birth-registration foundation, not pregnancy, conception, demographic simulation or automatic divine intervention. Existing actors are not retroactively modified.

Heaven's Unbroken Body has a configurable reconstructed structural integrity gift: paid timed activation prevents one classified kinetic injury within a configured damage limit, without reducing HP damage or preventing death. Failed activation spends force; expiry and other damage classes bypass it. Exact original probabilities, manifestation text, ward calibration and the remaining six named martial Supreme mechanics are unrecovered or unfinished. No campaign migration.

Local suite: 277 passing tests (9 new tests).

## Six further Supreme martial capability foundations

The remaining recovered Supreme names now have distinct optional reconstructed gifts. Primordial Heavenly War Body converts bounded surviving kinetic HP loss into Vital Force once per paid activation; World-Bearing Titan Body enables explicit load-gated contextual actions; Eyes of the Martial Origin enable resolution of analyses based on known observations, with no automatic knowledge; Void Emperor Physique manifests finite magical absorption; Myriad Weapon Sovereign Constitution transfers practice once from a compatible proven technique without skipping knowledge or demonstration; Primordial Adaptive War Body attunes to a survived environmental or spiritual exposure, then resists that class until expiry. All use the existing constitution, Vital Force, health, knowledge, action and chronology owners. No campaign migration or assertion of recovered original numerical specifications. Load values and hazard classes are coarse; no full equipment, combat, physical force, technique observation or autonomous adaptation simulation. All ten recovered names now have tested configurable capability examples, not complete production definitions.

Local suite: 285 passing tests (8 new tests).

## Graded inheritance ecosystem and lower martial lineages

The shared optional inheritance catalogue distinguishes Common, Uncommon, Rare, Exceptional, Legendary, Heavenly, Divine and Supreme innate constitutions; ordinary physiology has no special trait. Grade is separate from aptitude and native advancement. Additive population pools draw a grade first and a weighted trait within it, using the campaign RNG. The candidate ordinary-population distribution gives Supreme one birth per million draws per pool; family and exceptional origin rules remain separate. Only new actors can receive a population draw, once per native law; family-transmitted traits take precedence and governed family traits cannot be randomly granted after failed transmission. New parents and their descendants must be introduced in separate batches when generating parental traits. Graded Supreme definitions must agree with the birth-apparition registry. Expressed grades are visible to the owner, dormant origins and draw records remain private.

The exported `martialHeritage()` builder supplies 48 lower-grade native definitions across 12 branches, with action-specific aptitude-independent learning/control, reserve and bounded typed protection. New laws may include these entries; existing laws are not rewritten. Strongest matching passive inherited resistance applies once, and training damage bypasses it. The catalogue can grow beyond the old 100-trait per-law limit (now 4096). These are a starter catalogue and provisional rarity/effect calibration, not the full requested population of inheritances or final Supreme scaling. All ten prior Supreme examples remain intact; extraordinary structural effects require further deepening. Other native systems can register their grades and pools, but their actual abilities still need native implementation. No campaign migration.

Local suite: 293 passing tests (8 new inheritance tests).

## Permanent constitutional architecture

New MC-01 laws may opt into sequential, paid anatomical transformations with demonstrated realm, refined-pathway and formed-chamber prerequisites. These transformations preserve health deficits and injuries, do not refill Vital Force, and grant no realm or aptitude. An evolved constitution may unlock new trait-exclusive pathways, lower compatible technique expenditure (strongest discount, minimum one), or explicitly restore one eligible existing structural injury without restoring HP. The `deepenMartialLaw` builder binds three upper-grade and three Supreme examples to a new law: Mountain Load Lattice, Solar Marrow Furnace, Heavenly Breath Loop, Eternal Phoenix Marrow's two regenerative architectures, Nine-Sea Confluence, and Thousandfold's two branching architectures. Nine-Sea Confluence requires all three conventional and six additional chambers; the new twelve example pathways remain outside conventional counts. These are provisional reconstructed examples, not the final full Supreme catalogue, anatomy or balance. Existing laws and campaigns are unchanged.

Local suite: 302 passing tests (9 new architecture tests).

## Supreme constitutional laws

The optional `deepenSupremeLaw` builder adds two paid transformations each for the remaining seven Supreme martial examples. Completing both unlocks a persistent law: repeated surviving damage conversion, direct paid load or insight invocation, assimilation of absorbed magic, compatible first-study weapon memory, retained exposure adaptation with force expenditure, or automatic paid structural protection. These are reconstructed capabilities with provisional costs and bounded effects, not recovered final Supreme specifications. No rank, knowledge or mastery is granted automatically. Existing laws and campaigns are unchanged.

Local suite: 310 passing tests (8 new Supreme law tests).

## SC-01 soul cultivation foundations

The recovered eighteen transformation names and 268 conventional spiritual positions are preserved. The first eight transformations have executable sequential proofs, with distinct Origin Seed awakening, perception study, facet fortification, resonance formation, finite essence condensation, core formation, inner palace anchoring and refinement. Candidate dependencies link facets, channels, nodes, anchors and veils. Soul Units replenish through meditation; Soul Essence transfers from finite registered sources and is consumed separately from SU by structural proofs, including on failure. Fortification increases coherence capacity; spiritual HP damage reduces coherence first, then identity integrity and consciousness. Stabilization restores coherence only. Paid perception uses contextual observations and normal discovery, not unrestricted knowledge. Native potential and inherited trait expression reuse living-actor ownership and NPC actions use the existing scheduler. Existing campaigns are unchanged. Exact topology, thresholds and resource values are provisional; authority is reserved, and transformations 9–18, disembodied existence, soul techniques, deeper aptitudes and the full Soul inheritance catalogue remain unimplemented.

Local suite: 319 passing tests (9 new soul tests).

## SC-01 projection through dominion

New soul laws can opt into `candidateSoulLaw(true)` for transformations 9–12. A formed Soul Veil and opened anchors enable paid local projection, incarnation, split presence and domain demonstrations, followed by separate SU/Essence-funded proofs. Each presence is time-limited and bound to the actor's location; incarnation and multiplicity require distinct simultaneously active anchors. Manifestation-specific contextual actions require the earned transformation and an active presence for the whole action. Dominion grants a bounded authority modifier only to qualifying domain applications. All presences share one actor, health, knowledge, consciousness, resources and clock. Incarnation is a local spiritual manifestation, not a separate controllable body or possession; multiplicity does not grant parallel actions. Original numerical requirements were not recovered; configuration is provisional. Transformations 13–18, remote projection, independent soul survival, domain opposition and soul inheritances remain outstanding. Legacy eight-stage laws and existing campaigns are unchanged.

Local suite: 325 passing tests (6 new manifestation tests).

## SC-01 apex transformations

New laws may opt into `candidateSoulLaw(2)` for all eighteen recovered transformations. True Soul integrates identity through the second veil and active dominion, then permits paid identity repair without HP restoration. Undying Soul establishes a local existence anchor using the third veil; actual bodily death at the anchor can preserve the soul if SU, coherence, integrity and consciousness remain sufficient. Only pure, knowledge-constrained spiritual investigations remain possible after death, from the retained finite SU reserve; mortal actions, body movement and estate ownership are not restored. A linked divine identity disables disembodied actions. Sovereign Soul enhances domain authority after demonstration; World Soul binds to an established realm; Astral Soul traces a known link from another established realm to that bound realm for pure contextual investigations, without moving the body. Primordial Soul requires all 268 conventional structures and can expend SU to resist spiritual coherence loss, not bodily HP damage. All numerical requirements and mechanics here are provisional reconstructions. Independent vessels, unrestricted astral movement, soul combat and postmortem replenishment remain outstanding. No existing law or campaign migration.

Local suite: 333 passing tests (8 new soul apex tests).

## SC-01 aptitude and spiritual inheritance foundations

Optional soul laws support nine correlated aptitude families stored in shared private potential records; the same broad grade can produce different action modifiers and development efficiency. Assessment reveals the family profile without changing it. `soulHeritage()` supplies 34 lower-grade constitutions across seven grades and nine spiritual branches, with specialised learning/control, SU reserve, essence capacity and coherence effects. Three recovered Supreme Souls have distinct provisional gifts: Eternal Lotus Soul repairs identity and consciousness at an early transformation through paid SU and essence; Primordial Unbroken Origin spends SU on identity-only spiritual damage protection; Heaven-Devouring Soul Core converts finite Soul Essence into SU. The builder provides matching catalogue and birth-apparition classifications, for registration in new laws. All thirteen recovered Supreme names are retained; ten remain unimplemented. No grade caps advancement, no body HP restoration or independent turn is granted, and no campaign is migrated. Exact original aptitude distributions and Supreme abilities remain unrecovered.

Local suite: 341 passing tests (8 new soul identity tests).

## Four further Supreme Soul capabilities

The optional `soulHeritage(true)` catalogue adds Soul of Ten Thousand Minds, Heaven's Eternal Archive, Eyes of the Eternal Soul and Sovereign Resonance Heart. Parallel contemplation develops an eligible spiritual study while restoring coherence, within the same paid action. The archive engraves already-known facts in finite private memory slots and supports contextual applications requiring those engraved observations. Eternal Eyes provides paid enhanced spiritual analysis, not automatic knowledge. Resonance Heart expends SU on actual spiritual strain before coherence loss, without healing physical HP. Each uses shared actor, knowledge, chronology and resource ownership, and the shared Supreme birth classification. Original detailed abilities are unrecovered; these are provisional capability examples, not final constitutional architectures. Six recovered Supreme Souls remain unimplemented. Existing laws and campaigns are unchanged.

Local suite: 348 passing tests (7 new tests).

## Complete Supreme Soul capability catalogue

The opt-in `soulHeritage(2)` builder now includes all thirteen recovered Supreme Soul names and corresponding birth-apparition classifications, alongside 34 lesser constitutions. The six new reconstructed gifts support a prepared known-realm astral connection, early local anchored incarnation, single-use dream interpretation, early anchored survival after bodily death, realm-rooted coherence recovery during finite essence gathering, and time-limited facet-based spiritual sovereignty. Preparation costs SU and Essence; contextual uses pay SU, and dream preparation is consumed even on failed resolution. Survival does not restore bodily actions, and remote actions are restricted to pure contextual investigations. Register the larger catalogue in a separate batch from laws, actors and targets to respect the existing registration limit. Earlier builder configurations and campaigns are preserved. These are provisional capabilities, not complete original abilities or final Supreme architectures.

Local suite: 356 passing tests (8 new tests).

## Supreme Soul constitutional evolution foundations

New soul laws may opt into `deepenSoulLaw` after installing their inheritance traits. Four Supreme Souls gain two permanent, sequential transformations gated by existing spiritual anatomy, transformation proofs and actual SU/Essence expenditure. Eternal Lotus repairs coherence even after total coherence collapse if identity and consciousness survive; Primordial Unbroken Origin arrests otherwise complete identity loss by spending finite Essence, leaving critical integrity; Heaven-Devouring Soul Core expends stored Essence against spiritual strain rather than bodily HP; Heaven's Eternal Archive engraves newly resolved soul-assisted discoveries at additional SU cost, respecting its finite archive capacity. These capabilities do not grant transformation ranks, revive bodies or create knowledge. They are provisional reconstructions, not final recovered specifications. Nine Supreme Souls and deeper lesser architectures remain outstanding. Existing laws and campaigns are unchanged.

Local suite: 363 passing tests (7 new architecture tests).

## Four further permanent Supreme Soul laws

The opt-in `deepenSoulLaw(l,true)` extends the four existing architectures to eight. Myriad Consciousness Palace combines eligible study with coherence recovery and bounded SU circulation from its paid contemplation; Sovereign Harmonic Circuit restores coherence from completely resisted spiritual strain at its existing SU cost; Living Soul Tree converts part of newly gathered finite Essence into identity and consciousness repair at its bound realm; Deathless Origin Wheel permits a genuinely retained Soul Beyond the Cycle to convert remaining Essence into SU after bodily death. The last action is pure, finite, requires the evolved trait and retained identity, and never restores bodily actions or changes death, estate or divine-link rules. Earlier four-law builder and existing campaigns remain unchanged. Five Supreme architectures remain outstanding. Names, thresholds and effects are provisional reconstructions.

Local suite: 369 passing tests (6 new tests).

## Complete Supreme Soul architectural evolution

The opt-in `deepenSoulLaw(l,2)` builder supports all thirteen Supreme Soul architectures. Boundless Astral Bridge supports reverse investigation across the prepared realm pair with known destination evidence. Myriad Presence Network permits pure remote spiritual inquiry through an existing timed manifestation at its original location, not another actor or physical vessel. Enduring Dream Palace supports two paid attempts from one preparation, consuming a charge on failure as well as success. Origin Gaze Lattice substitutes two coherence per missing SU, preserving positive coherence. First Spirit Firmament applies bounded facet-based authority to ordinary pure spiritual investigation for the duration of its local field, without stacking modifiers. All remain knowledge-constrained and grant no native rank. Earlier builder options and campaign laws remain unchanged. Detailed names, costs and effects are provisional, not recovered canon.

Local suite: 375 passing tests (6 new tests).

## Upper-grade lesser Soul architectures

The opt-in `deepenSoulLaw(l,3)` builder adds seven two-stage lesser constitutions to the thirteen Supreme architectures, preserving earlier options and catalogue grades. Celestial Origin and Star Reservoir expand coherence and Essence capacity without refilling; Divine Origin repairs consciousness during paid stabilization; First-Origin Vessel spends SU to mitigate nonterminal identity overflow; Heavenly Essence converts a bounded part of newly gathered Essence into SU; Divine Essence Sea expands SU capacity and consumes Essence for coherence recovery during meditation; Heavenly Harmony reduces ordinary perception cost by one SU, never below one. All effects require earned architecture and use existing actor, resource and resolution ownership. No new grade, rank, survival exception or knowledge bypass is granted. These are provisional candidate mechanics, not original recovered specifications. Lower-grade catalogue breadth, combat calibration and deeper lesser evolution outside these seven remain open. No campaign migration.

Local suite: 384 passing tests (9 new tests).

## Arcane Cultivation: Circles 0–5

The recovered expanded ladder names all 21 Circles from Spark (0) to Absolute Magus (20). Optional `candidateArcaneLaw()` laws implement the first six through High Magister. The existing actor mana balance is the sole MU reserve; native capacity grows without refilling, and circulation restores its deficit. Core ignition and sequential channel, node, junction, affinity and formation development support paid advancement alongside proven spells of increasing complexity. Registered spells are composed from exactly one essence, one form and optional distinct modifiers; learned principles, known manual, derived MU cost, complexity, throughput and practice precede separate proof. Contextual casting pays the derived cost on success or failure, and failed practice or casting reduces stability. NPC cultivation uses the same resolver. Exact anatomy totals, numerical calibration and component catalogue are provisional; sustained spells, range and duration effects, opposed combat, inheritance, higher Circles and Sovereign Manifestations are not yet implemented. No campaign migration.

Local suite: 393 passing tests (9 new arcane tests).

## Intermediate Arcane Circles 6–10

The opt-in `candidateArcaneLaw(true)` extends the recovered Circle names through High Sage without changing legacy six-Circle laws. Five new structural bands add 25 positions to the existing core and early 25 structures. Grand Magister requires paid external-field attunement; Archmage requires a proven two-essence spell; Grand Archmage requires successful use of a prepaid timed sustained spell; Sage requires paid refinement of a proven spell circuit; High Sage requires successful field-assisted application of a refined high-complexity spell. Composite patterns derive available applications and mana cost from their components and select one application per action. Sustained spells and fields remain location- and duration-bound; refined circuits reduce only their own casting costs. All casting and cultivation share actor mana, chronology, context and resolver; failed attempts pay costs and may reduce stability. Requirements and calibration are provisional reconstructions. Range beyond the current location, general spell opposition, advanced Circles, Sovereign Manifestations and arcane inheritances remain outstanding. No campaign migration.

Local suite: 400 passing tests (7 new intermediate Arcane tests).

## Advanced Arcane Circles 11–15

The opt-in `candidateArcaneLaw(2)` adds five structural bands (76 positions including the core), integrated refined spell circuits, three-essence composition, local timed Release and Domain manifestations, and field-Release convergence. Advancement requires separate paid demonstrations using proven spells of sufficient complexity. Release is spell-bound; Domain can support other integrated spells within the anchor spell's application scope. Effects use the shared mana balance, clock, contextual resolver and knowledge restrictions; manifestation modifiers do not stack with the external field modifier. New spells and contextual targets can be registered at runtime without scenario-specific code. Earlier six- and eleven-Circle laws remain unchanged. All new numerical and structural requirements are provisional; World manifestation, Circles 16–20, opposed authority and broader spell interactions remain open. No campaign migration.

Local suite: 407 passing tests (7 new advanced Arcane tests).

## Arcane apex Circles 16–20

The opt-in `candidateArcaneLaw(3)` completes the 21 recovered Circle titles with 101 candidate conventional structural positions. Sovereign Magus requires a paid World manifestation anchored to an existing realm and demonstrated compatible casting. Astral Magus requires a known linked realm and successful pure remote inquiry; this does not move the actor or permit remote physical actions. World Magus binds the existing realm through an integrated circuit, enabling paid World renewal without an active Domain. Realm Magus forges and demonstrates a single application-scoped Personal Law; Absolute Magus unifies it through an integrated high-complexity circuit and completed anatomy, improving scoped casting efficiency. World fields remain time-bound and share mana, chronology, knowledge and contextual resolution. Runtime-created spell definitions use the same rules. Existing earlier law configurations remain unchanged. Exact structure counts, thresholds, effects and durations are provisional. Unrestricted world creation, general spell opposition, broader range and Arcane inheritances remain open. No campaign migration.

Local suite: 415 passing tests (8 new apex Arcane tests).

## Arcane aptitude and inheritance foundations

The opt-in `withArcaneIdentity(candidateArcaneLaw(3))` builder adds seven correlated aptitude families and 36 candidate constitutions (31 lower-grade, five Supreme). Talent profiles affect native learning and resolution without imposing a rank ceiling. Inherited traits remain dormant until paid expression; capacities change without refilling mana. Infinite Astral Mana Heart increases circulation and capacity, Heaven's Perfect Circuit improves casting economy, Myriad Element Origin aids essence study and composite casting, Eyes of the First Arcana improves knowledge-constrained contextual casting, and World Devouring Mana Core absorbs finite registered mana stock. The shared inheritance catalogue, birth apparitions, resources, time and action resolver remain authoritative. All names of the seven families and five Supreme inheritances are recovered; their numerical effects and lesser catalogue are provisional reconstructions. Architectural evolutions and broader spell interactions remain outstanding. Existing law configurations are unchanged; no campaign migration.

Local suite: 423 passing tests (8 new Arcane identity tests).

## Supreme Arcane architectural evolution

The opt-in `deepenArcaneLaw(withArcaneIdentity(candidateArcaneLaw(3)))` adds two paid structural stages to each of the five Supreme Arcane inheritances. Perpetual Astral Circuit renews live local manifestations at a mana cost within their existing duration bounds; Heavenly Circuit Concordance transmits refinement between compatible proven spell patterns; Myriad Essence Constellation comprehends multiple eligible essences from a known manual; Living Formula Observatory comprehends eligible form and modifier principles from a known manual; World Assimilation Crucible consumes finite absorbed mana stock to repair stability even at full reserve. All preserve existing spell mastery, authority scope, knowledge, resource, action and Circle requirements. Earlier laws remain unchanged. Names, requirements and effects are provisional. Lower-grade evolution and general magical opposition remain open. No campaign migration.

Local suite: 431 passing tests (8 new Supreme Arcane tests).
