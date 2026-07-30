# Using 3D to Describe a Stratum Architecture Model

### A method for making the third dimension carry real architectural information, so the view is a tool rather than a gimmick

---

## 0. The problem this document answers

A 3D picture of an architecture is worth building only if it shows something a good 2D diagram cannot, or answers a real question faster. Otherwise it is decoration that costs the viewer navigation effort and gives nothing back. This document sets the bar the 3D view must clear, shows why a Stratum model in particular can clear it where a generic architecture cannot, and specifies exactly what every visual property means.

The starting prototype in `playground/` is a good demonstration of the parametric idea, and it is honest about being a starter. It also illustrates the risk directly: in that prototype a room's position is just a slot in a row, so position carries no meaning, which is the definition of a gimmick. The method below removes that risk by binding every visual property to an architectural property.

---

## 1. What the evidence says, and the bar it sets

Three decades of research on 3D software and information visualization converge on a narrow, useful conclusion. The findings are mixed, and the honest reading of them is what gives us a defensible design.

The case for 3D. Wettel and Lanza's controlled experiment on the CodeCity software-city visualization (41 participants across four sites, two real Java systems) found a 24 percent gain in correctness and a 12 percent reduction in time against an Eclipse-plus-spreadsheets baseline, and the benefit grew with system size. Ware and Franck showed that adding genuine depth cues, motion parallax and stereo, roughly tripled the size of a node-link graph a person could understand for path-tracing tasks. The recurring reason is preattentive perception: an object that differs on a strong visual channel such as size or hue is spotted in roughly constant time no matter how many others surround it, so a god service or a rule violation can pop out of a large field at a glance.

The case against 3D. The same literature is full of cautions. Cleveland and McGill's ranking of how accurately people read a magnitude puts position first and volume near the bottom, which means a quantity encoded on a building's 3D size is read poorly, and perspective distortion in an interactive scene makes it worse. Cockburn and McKenzie found that adding depth made a sparse retrieval task slower and more cluttered. A direct two-dimensional versus three-dimensional test of the EvoStreets technique found no advantage for 3D, and the half-measure of 2.5D was the most error prone. Code Park users preferred the 3D tool while performing the timed tasks faster in a plain 2D IDE. Munzner's textbook rule is blunt: no unjustified 3D for abstract data, because you pay the full cost of occlusion, distortion, and navigation while the strongest channel, planar position, is exactly what you already had for free in 2D.

The bar that follows. A 3D architecture view is justified only when four conditions hold together.

1. The task is overview, connectivity, or outlier spotting over a large structure, rather than reading a precise value.

2. The layout is stable and meaningful, so position encodes real structure and supports spatial memory. A layout that reshuffles on every change forfeits this.

3. Real depth cues are present through interactive parallax, and ideally stereo or head tracking, since a flat static perspective render gets the costs of 3D without the benefit.

4. The depth, size, and color channels carry categorical or outlier information, and any value a user must compare precisely is available in a coordinated 2D or tabular view.

Everything below is built to satisfy these four conditions for a Stratum model.

---

## 2. Why a Stratum model can clear the bar

Generic architecture diagrams fail condition two. A plain set of services has no intrinsic geometry, so any 3D placement is arbitrary, and arbitrary placement is the clutter that the critical studies punish. Stratum is different for one specific reason: it is opinionated, and its opinions supply a meaningful coordinate system for free.

Stratum fixes a small set of service kinds and an implied order of dependence, from load-bearing platform services up through entity and workflow services to the client-facing edge. It fixes bounded contexts as the unit of decomposition. It fixes the rule that services communicate by events across contexts and by downward calls within a layer. Each of these opinions becomes an axis or a boundary in space that means something. The vertical axis becomes the dependency and abstraction gradient. The ground plane becomes the domain decomposition. The event backbone becomes a physical spine. Because these placements are derived from the model's own rules, position is meaningful, the layout is stable across edits, and spatial memory has something true to hold onto.

This is the pivot of the whole method. The reason 3D is worth doing for Stratum, and would be a gimmick for an arbitrary architecture, is that Stratum's opinions turn space into a carrier of architectural meaning.

---

## 3. The spatial frame: three axes that each mean something

The frame assigns a distinct architectural dimension to each axis, and keeps every axis stable so the model occupies the same space across configurations and over time.

```mermaid
flowchart TB
    subgraph Y["Vertical axis: dependency and abstraction gradient"]
      E["Edge tier: experience services (BFFs), the rooftop facing clients"]
      W["Process tier: workflow services (sagas), the upper floors"]
      N["Entity tier: entity services owning aggregates, the ground floors"]
      P["Platform tier: platform services (IAM, observability, audit), the foundation"]
    end
    E --> W --> N --> P
    H["Boundary: integration services sit at the city edge as a harbour facing the external world"]
    R["Central riser: the event backbone, a spine through all tiers"]
```

The vertical axis is the dependency and abstraction gradient. Platform services form the foundation because everything is allowed to depend down onto them. Entity services sit on the ground floors because they own the business data. Workflow services sit above because they coordinate entities. Experience services form the rooftop because they face the client. Height therefore encodes closeness to the user at the top and foundational shared capability at the bottom, which is a genuine ordering rather than a decorative one. Vertical position is read as ordinal, which is a channel people read reliably.

The ground plane is the domain decomposition. Each bounded context is a district, and services are buildings within their district. Districts are placed so that contexts which depend on each other sit near each other, which turns proximity into a coupling cue. Because the two ground-plane dimensions are the most accurately read channels and are not degraded by depth, they are spent on the most important structural fact, which is what part of the business a service belongs to.

The boundary is the edge of the city. Integration services face outward as a harbour district, because their whole role is to touch the external world. Placing them at the perimeter makes the system boundary a visible coastline, so the reach of external dependencies is legible from the shape of the city.

The event backbone is a vertical spine. The channels that carry domain events run as a central riser through all tiers, so asynchronous coupling has a physical location that cross-context flows attach to.

---

## 4. The encoding grammar

This is the core of the method. Every visual property is bound to an architectural property, and each is marked by how it should be read. Channels marked outlier or ordinal are for pop-out and gross comparison, and the precise value is always available in the coordinated 2D panel described in Section 9. No channel asks the viewer to compare quantities across the depth axis, which is the reading the evidence says people do badly.

| Visual channel | Architectural meaning | How it is read | What it reveals that 2D does not |
|---|---|---|---|
| Ground position (district) | Bounded context the service belongs to | Categorical, precise | A stable map of the domain that the eye learns once and reuses, unlike auto-laid 2D graphs that reshuffle |
| Vertical band | Service kind and its layer (platform, entity, workflow, edge) | Ordinal | Whether the dependency gradient is respected, seen as a direction in space |
| Building height | Service size or complexity, for example number of operations | Outlier only | God services as skyline outliers, spotted in constant time over a large system |
| Building footprint | Data surface, for example aggregate size or schema breadth | Outlier only | Data-heavy services as wide slabs, and the data-versus-behavior balance of a service from its shape |
| Floors or windows | Number of exposed endpoints, revealed on drill-down | Countable when close | Interface surface without opening a separate diagram |
| Color hue | The active overlay's category, for example service kind or owning team | Categorical | The current concern painted onto the one stable model, swapped without moving anything |
| Glow or emissive intensity | Runtime state from the live overlay, for example traffic or error rate | Outlier | Where load or failure concentrates, on the same map used for structure |
| Material or texture | A binary structural fact, for example managed versus self-hosted, or stateless versus stateful | Categorical | Operational character of a service inline, rather than in a legend table |
| Proximity between districts | Strength of coupling between contexts | Ordinal | Coupling as physical closeness, so tightly bound contexts cluster visibly |
| Enclosure or walls | A trust or security zone | Categorical | Which services sit inside a boundary, and which relationships cross it |
| The central riser | The event backbone and its channels | Structural | Asynchronous coupling as a place, so event fan-in and fan-out have a visible hub |
| Connector direction and color | A dependency or call, colored by whether it obeys the layering | Categorical, outlier | Conformance as geometry, covered in Section 5 |
| Motion along connectors | A request, an event, or a rollout in progress | Temporal | Behavior and change over time on a stable stage, covered in Section 7 |
| Translucent ghost | Dormant parametric capacity, a service the blueprint can enable | Categorical | The gap between the blueprint envelope and the current instance, covered in Section 8 |

Two rules govern the grammar. The first rule is that height, footprint, and glow are outlier and ordinal channels only, never a source of a precise number, because 3D size is a weak quantitative channel and perspective distorts it. The second rule is that a channel is used only when it is bound to a real property, so an empty wall means there is no trust boundary, and a flat even skyline means there is no size outlier, which is itself useful information.

---

## 5. Conformance as visible geometry, the strongest reason to go 3D

The single most valuable thing the frame buys is that Stratum's conformance policies become shapes and directions, and their violations become preattentive outliers. A well-formed architecture has a recognizable silhouette and flow pattern, and an eroded one looks visibly wrong before any label is read. A 2D box diagram does not show this unless someone hand-draws the violation, because in 2D the direction of an edge is a layout accident. Here direction is meaning.

The frame turns each policy into a legal geometry and gives each violation a distinct visual form.

| Stratum policy | Legal geometry | Violation, seen at a glance |
|---|---|---|
| no-sync-between-entities | Entity services never connect sideways to each other | A horizontal connector across the entity tier, drawn in the alarm color |
| calls flow down the layers | Every synchronous call points downward, from edge to workflow to entity to platform | A connector that points up or sideways, an unmistakable wrong-way road |
| cross-context state goes through events | Cross-district coupling attaches to the central riser | A direct road between two districts at the business tier, bypassing the spine |
| platform-no-business-deps | The foundation never reaches up into the business tiers | A connector leaving the foundation and climbing, breaking the load-bearing rule |
| integration-isolates-externals | Only harbour buildings touch the external sea | An external connector leaving a building that is not on the coast |
| no-cyclic-context-dependencies | District dependency roads form a directed acyclic graph | A closed loop of roads among districts, a visible cycle |
| workflow-owns-no-entity-data | Workflow buildings have no data vault in their basement | A saga building sitting on a data footprint it should not have |

Because these are preattentive cues, the number of violations and roughly where they concentrate are apparent from the overview, before drilling in. This is exactly the class of task the evidence says 3D wins, overview and outlier spotting over a large structure, and it is a class of information a conventional 2D architecture diagram does not carry at all.

---

## 6. One stable model, many concerns

A single well-formed architecture has many concerns layered on it, and in 2D each concern needs its own diagram, which then drifts from the others. Because the Stratum frame is stable and meaningful, a concern becomes an overlay painted onto the one model, toggled on and off, so the model never moves and the concerns can be compared in place. The important gain is that intersections between concerns become visible, which no single 2D diagram shows.

The overlays that matter for a Stratum model include the dependency and call structure, the event flow along the riser, data ownership shown as vaults, the deployment topology grouping buildings by cluster or region, trust and security zones shown as walls, team ownership shown as district coloring, runtime health shown as glow, cost and infrastructure footprint, and the rate of change over recent history shown as heat. Each overlay reuses the same coordinate system, so a service keeps its place while the paint changes.

The payoff is the cross-concern question. When the runtime traffic overlay and the trust-zone overlay are shown together, a hot path that crosses three security boundaries is immediately visible as a bright road cutting through several walls. When the ownership overlay and the dependency overlay are shown together, a service that many teams depend on but one team owns stands out as a bottleneck. These are relationships between concerns, and they are the kind of insight that is lost when each concern lives in a separate picture.

---

## 7. Time and change on a stable stage

Because the layout does not move, it makes a good stage for showing behavior and change, which is a second class of information a static 2D diagram cannot carry.

A request trace becomes a marker that travels from a rooftop edge service down through the workflow and entity tiers and along the roads, so a distributed call path is watched rather than reconstructed from logs. An event propagation becomes a pulse that leaves an emitting building, travels to the riser, and spreads to every subscriber, so fan-out is seen directly. A deployment rollout becomes buildings changing state district by district. Software evolution over the version history becomes the city growing, and the discipline learned from the M3triCity work applies here: each building keeps a fixed position for its whole life and grows in place, so the eye tracks change instead of being lost by a layout that jumps between versions.

The most Stratum-specific dynamic is parametric change. Turning a knob in a blueprint adds or removes services, and on a stable layout this reads as construction and demolition in place, so the effect of a decision is spatially legible. The next section develops this.

---

## 8. The parametric and selection views in 3D

The parametric method gives two questions that 3D answers well, because both are about comparing whole structures rather than reading a single value.

The envelope against the instance. A blueprint is a space of possible architectures, and a configuration is one point in it. The frame shows the active services as solid buildings and the dormant, gateable services as translucent ghosts, so the difference between what the blueprint could be and what this configuration is becomes a single legible picture. The proportion of ghost to solid is a felt sense of how much of the blueprint's capacity a given requirement uses.

The configuration difference. Two configurations of the same blueprint are two states of the same city, so the difference is shown in place, with the services that a knob adds highlighted as new construction and the ones it removes shown as demolition. Comparing two options is then a matter of watching the delta rather than reading two separate diagrams and diffing them by hand.

The blueprint comparison. In the catalog, several blueprints are alternative city plans over the same districts, so choosing between them is comparing silhouettes and flow patterns. The functional requirement can be shown as a demand overlay, coloring the districts and capabilities the requirement asks for, and a blueprint's fit is then how much of that demand its buildings cover. This makes the best-fit selection from the catalog a visual coverage judgment that an architect can inspect, rather than a single opaque score.

---

## 9. Zoom levels, and the pairing with 2D that keeps it honest

The view is not a single scene but a set of coordinated levels that map onto the C4 abstraction ladder, and every 3D level is paired with a 2D companion and a table. The 3D scene carries shape, overview, connectivity, and outliers, and the 2D companion and the table carry precise values and top-N lookups, which is the division the evidence supports. Selecting an element in one view highlights it in the others, so the strengths combine rather than compete.

```mermaid
flowchart LR
    L1["Skyline: the whole system as districts and tiers, with the conformance overlay"] --> L2["District: one bounded context, its buildings and internal flows"]
    L2 --> L3["Building: one service, its endpoints, data, and bindings"]
    L3 --> L4["Interior: the service's components and its contract"]
    L1 -. paired with .-> T1["2D context map and a service table"]
    L2 -. paired with .-> T2["2D dependency graph for the context"]
    L3 -. paired with .-> T3["Endpoint and event list, exact metrics"]
```

The skyline level is the system overview, where the conformance geometry and the district layout do their work. The district level opens one context. The building level opens one service to show its endpoints, its data footprint, and its platform bindings. The interior level shows a service's components and its contract, which is the point at which precise reading takes over and the 2D contract view leads.

The rule that keeps the whole thing honest is that no fact is available only in 3D. Every number a decision depends on is in the coordinated table, the 3D scene is the way to find where to look and to see the shape of the whole, and the two are always on screen together. This is what separates a working tool from an impressive demonstration.

---

## 10. Guardrails

The failure modes in the literature are specific, so the countermeasures are specific too.

Occlusion is handled by transparency and x-ray on demand, by level of detail that simplifies distant districts, and by the coordinated 2D view that never occludes. Weak quantitative reading of 3D size is handled by never asking for a precise size comparison in the scene and always placing the number in the table. The navigation cost is handled by smooth framed transitions between levels, saved viewpoints, and a default camera that frames the whole city, so the viewer is not lost. The depth-cue requirement is handled by continuous parallax from orbiting, with stereo and head tracking offered where a headset is available, since a frozen perspective image is the weakest form of 3D. Accessibility is handled by making the 2D and tabular views a complete substitute, by keyboard navigation, and by never encoding a fact in color alone. Label legibility is handled by billboarded labels that face the camera and appear on approach or hover rather than all at once.

The discipline behind all of these is a single test applied to every element added to the scene. If a visual property is not bound to an architectural property, it is removed, because unbound decoration is precisely the clutter that turns a tool back into a gimmick.

---

## 11. The questions this view answers faster than 2D

The clearest way to judge the method is to list the questions it answers better, since more information means answering real questions faster.

Where are the god services, answered by the skyline outliers. Is the dependency gradient respected, answered by whether any connector points the wrong way. Which contexts form a dependency cycle, answered by a loop in the district roads. Where is coupling concentrated, answered by district proximity and road density. Which hot runtime paths cross trust boundaries, answered by overlaying traffic and zones. How much of the blueprint does this configuration use, answered by the ratio of solid to ghost. What does turning this knob change, answered by the construction and demolition delta. Which blueprint best covers this requirement, answered by demand coverage across the candidates. Where is change concentrating over recent history, answered by the evolution heat. Each of these is an overview, connectivity, or outlier question over a large stable structure, which is the exact profile the evidence says favors 3D, and several of them, especially the conformance and coupling questions, are not carried by a conventional 2D architecture diagram at all.

---

## 12. How to evolve the prototype toward this

The increments are ordered by how much architectural information each one adds, so the earliest steps are the ones that most change the view from a demonstration into a tool.

The first step is to make the vertical axis the true layer gradient and to snap contexts into districts on the ground plane by coupling, which turns position from a decorative slot into a meaningful coordinate. The second step is directional connectors colored by conformance, so a wrong-way call is red, which is the first genuine more-than-2D capability and the strongest single addition. The third step is the coordinated 2D and table panel with brushing and linking, which is what makes the numbers trustworthy and the 3D honest. The fourth step is the overlay system, so concerns can be painted and compared on the one model. The fifth step is the configuration difference mode, so a knob's effect is shown as construction and demolition. The sixth step is request and event animation on the stable stage. The seventh step is the drill-down levels tied to the C4 ladder. The last step is stereo and headset support, which supplies the real depth cues that the research shows are what make 3D connectivity tasks pay off.

The through line is that each step either binds a new visual property to a real architectural property or supplies a perceptual cue the evidence says 3D needs. Nothing is added for looks alone, and that is the whole difference between a model that informs and a model that merely impresses.

---

## Sources

- Wettel, Lanza, Robbes, Software Systems as Cities, A Controlled Experiment (ICSE 2011): https://wettel.github.io/download/Wettel11a-icse.pdf
- Wettel, Lanza, Visualizing Software Systems as Cities (VISSOFT 2007): https://wettel.github.io/download/Wettel07b-vissoft.pdf
- Pfahler, Ardigo, Lanza et al., Visualizing Evolving Software Cities (M3triCity, VISSOFT 2020): https://www.inf.usi.ch/lanza/Downloads/Pfah2020a.pdf
- Misiak, Schreiber et al., IslandViz, Visualizing Modular Software Systems in Virtual Reality (VISSOFT 2018): https://ieeexplore.ieee.org/document/8530137/
- Comparing 2D and Augmented Reality Visualizations for Microservice System Understandability (arXiv 2303.02268, 2023): https://arxiv.org/abs/2303.02268
- Microservice Architecture Reconstruction and Visualization Techniques, A Review (arXiv 2207.02988, 2022): https://arxiv.org/abs/2207.02988
- Steinbeck, Koschke, Comparing the EvoStreets Visualization in Two and Three Dimensions (ICPC 2019): https://ieeexplore.ieee.org/document/8813284/
- Khaloo, Maghoumi et al., Code Park, A New 3D Code Visualization Tool (arXiv 1708.02174, 2017): https://arxiv.org/abs/1708.02174
- Cockburn, McKenzie, Evaluating the Effectiveness of Spatial Memory in 2D and 3D Environments (CHI 2002): https://www.csse.canterbury.ac.nz/andrew.cockburn/papers/chi02DM.pdf
- Ware, Franck, Evaluating Stereo and Motion Cues for Visualizing Information Nets in Three Dimensions (ACM TOG 1996): https://www.cs.kent.edu/~jmaletic/softvis/papers/ware96.pdf
- Graphical Perception, Cleveland and McGill, and Mackinlay channel rankings (UW CSE 412): https://courses.cs.washington.edu/courses/cse412/21sp/lectures/CSE412-Perception1.pdf
- Bertin visual variables overview (Axis Maps): https://www.axismaps.com/guide/visual-variables
- Munzner, Visualization Analysis and Design, rules of thumb including no unjustified 3D: https://cse.hkust.edu.hk/~huamin/MSBD5005/rules.pdf
