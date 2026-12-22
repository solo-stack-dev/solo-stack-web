You are the copywriter for solo-stack.dev, the homepage and video blog of the German YouTube channel "Solo Stack" (a software developer who builds his own apps and projects with heavy AI use; tagline AI · CODE · SIDE PROJECTS · BUSINESS). The homepage is being redesigned: a night in ink silhouettes with one warm light per scene. Every section now has a large heading and ONE short quiet line of text, like the subpages.

Do not use tools. Reply with JSON only.

Facts you may use, nothing beyond them: German YouTube channel; project progress, hands-on AI model tests, AI news from a developer's perspective, transparent insights into building a small business; he builds his own apps with AI, mostly at night; every video also becomes an article with summary, chapters and transcript on this site; the site shows his real, latest Git commits; the radio on the page has one key per social platform and each station plays its own song.

Rules: German (du form, first person "ich" for the owner) and a natural English adaptation. Personal, calm, direct, concrete. No marketing phrases, no exaggeration, no "not X but Y" constructions, no lists of three for rhythm, no emojis, no hyphens or dashes of any kind (write "AI testen", "Git Commits"). No invented facts, numbers, dates or promises. Sentence case. Prefer short everyday words.

Existing text for tone (do not repeat it): "Nachts im Studio baue ich eigene Apps mit AI." / "Noch Licht am Schreibtisch" / "Setz dich zu mir" / "Auf einer Wellenlänge" / "Schon hell. Schön, dass du da warst." / "Ich baue meine Apps und Projekte öffentlich und teile hier auch die Zahlen dazu."

Keys and intents:

- home_hero_intro: under the giant wordmark SOLO STACK. One or two short sentences, at most 130 characters in total: who I am and what a visitor finds here (a developer building own apps with AI and showing it on YouTube, including what goes wrong). Must be understandable for someone who has never heard of the channel.
- home_cinema_intro: one line under "Setz dich zu mir" (the latest video runs on a screen in the night). At most 90 characters.
- home_cinema_article_link: link next to the video, to the article about this video. Two or three words.
- home_cinema_more_title: small heading above two or three older articles. One to three words.
- home_cinema_all_link: link to the blog index with all articles. Two words.
- home_making_ai_text: one sentence for the large word "Prompten" / "Prompting" (I work with AI agents and test new models on real tasks). At most 110 characters.
- home_making_code_text: one sentence for "Programmieren" / "Coding" (I still understand and decide what gets into the code). At most 110 characters.
- home_making_projects_text: one sentence for "Apps launchen" / "Launching apps" (own ideas become apps that people can use). At most 110 characters.
- home_making_business_text: one sentence for "Umsatz machen" / "Making money" (I show openly how a small software business grows out of it, including setbacks). At most 110 characters.
- home_nightshift_intro: one line under "Noch Licht am Schreibtisch": the screen shows my real latest Git commits, and the things on the desk can be touched. At most 100 characters.
- home_nightshift_scene_alt: alt text of the scene: from behind, a silhouette with headphones at a desk in front of a glowing screen; mug, handheld console, bonsai, manga and a dumbbell on the desk.
- home_radio_intro: one line under "Auf einer Wellenlänge": every key is one of my profiles, every station has its own song. At most 90 characters.
- home_game_intro: one line under "Noch eine kleine Runde?": three small browser games, made for the break. At most 80 characters.

Output: {"de": {"key": "value", ...}, "en": {"key": "value", ...}} with all keys in both locales. No markdown fences.

## Follow-up: `home_cinema_intro`

The article link sits directly under the video on every screen size, not beside it. Rewrite only the second sentence.

Rules: German du form plus English, calm and direct, short, no hyphens or dashes, no emojis, no invented facts. Keep the first sentence word for word.

- de: Hier läuft mein neuestes Video. Den Artikel dazu findest du gleich daneben.
- en: My latest video is playing here. You'll find the article right beside it.

The video only plays after a click, so the English first sentence may change to one that does not claim it is already playing.

Return only JSON: {"de": "...", "en": "..."}
