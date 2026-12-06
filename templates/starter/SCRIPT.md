# Starter Short Script Template (720×1280 · 35 s · 30 fps CFR)

Target **85–95 spoken words** (`~33–37 s` at ~2.55 words/sec with natural pauses).
Generate narration via `python3 scripts/gen_voice_v4.py --script SCRIPT.md --out voice/ --lang en`,
then load `voice/words.json` into `<PopCaptions words={...} />` (1–3 words per beat, centered lower-third).

```text
He bought the cheapest car on the lot for four hundred bucks.
[pause 0.3s]
Clear blue skies. Empty highway. Not a single warning light on the dash.
[pause 0.3s]
By sunset, he finally pressed the brake pedal at Exit forty-two.
[pause 0.25s]
Nothing happened. Zero brakes.
[pause 0.35s]
Then the rain hit. Wipers screaming across the glass at sixty-two miles an hour, red taillights smearing across black asphalt ahead.
[pause 0.35s]
He rolled safely into an uphill ramp — only to find the previous owner's final notice sitting right on the workbench.
```

> Word count: **91 spoken words** (~35.0 s / 1050 frames @ 30 fps CFR).
