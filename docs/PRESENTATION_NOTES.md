# Main presentation notes
Order: (1) original CampusSphere scope, (2) Smart layer: AI + experimentation, (3) results, (4) future scope.
- Problem: attendance shortage, scattered resources, no feedback loop on features.
- Solution: role-based portal + context-aware AI assistant + attendance recovery planner + Flagsmith experiments.
- Architecture: React/Vite -> Express/Mongo -> Gemini/Groq/Adaption; Flagsmith SDK (browser + Node) -> warehouse -> Experiment Lab.
- Safety: AI sees only the logged-in student's own data; numbers calculated in code, not by the LLM; Flagsmith failure falls back to control; admin approval + audit log.
- Judging map: Use of Flagsmith (3 experiments, client + server SDK), Impact (attendance + study help), Creativity (experimenting on AI itself), Demo video.
- Future: timetable AI, parent portal, placement readiness score.
