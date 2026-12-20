# Third-party notices / 第三方署名

This file records the projects whose code, styles, or interaction patterns were
used or referenced, along with their notices. The license texts below apply to
those third-party projects, not as a license statement for `dsh-mindmap` itself.

## dsh-thoughtdag / ThoughtDAG

- **Project:** ThoughtDAG — <https://github.com/chenxiachan/thoughtdag>
- **Package:** `dsh-thoughtdag` 0.5.30 — <https://www.npmjs.com/package/dsh-thoughtdag>
- **License:** MIT — Copyright (c) 2026 Xia Chen
- **What was used:** The visual language and parts of the implementation in
  `lib/client.js` are adapted from ThoughtDAG: the theme token palette, node /
  panel / minimap / controls CSS, shadow and radius values, fade-in and
  selected-glow keyframes, minimap color mapping, node focus styling, the model
  picker, node-type icons, and the mainline locator rail. Related comments in
  `lib/client.js` mark those sections.

```text
MIT License

Copyright (c) 2026 Xia Chen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## DeepSeekRuntime (DSH)

- **Project:** DeepSeekRuntime — <https://github.com/deepseek-ai/deepseek-harness>
- **License:** MIT — Copyright (c) 2026 DeepSeek
- **What was used:** Host platform services, plugin and client-slot conventions,
  storage/session/model APIs, and the `window.__ModuleLoader__` client-plugin
  shape. No DSH source code is included in this repository; `dsh-mindmap` is an
  independent third-party plugin and is not an official DeepSeek project.

```text
MIT License

Copyright (c) 2026 DeepSeek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## React Flow (xyflow)

- **Project:** React Flow / xyflow — <https://github.com/xyflow/xyflow> (<https://reactflow.dev>)
- **License:** MIT — Copyright (c) 2019-2025 webkid GmbH
- **What was used:** Layout and interaction reference for the MiniMap and
  Controls (fit/zoom/viewport behavior, control styling); this was reached
  through ThoughtDAG's implementation and then reimplemented here. No React
  Flow package, source code, or runtime dependency is bundled.

```text
MIT License

Copyright (c) 2019-2025 webkid GmbH

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Fonts

The stylesheet names `Inter Variable`, `JetBrains Mono Variable`, `PingFang SC`, and
other system font families, but this repository does **not** bundle any font
files. Inter and JetBrains Mono are distributed by their authors under the SIL
Open Font License 1.1; PingFang SC is an Apple system font. Font rendering is
provided by the host application and the user's system.

## Other assets

The UI glyphs in `lib/client.js` are inline SVG paths authored for this plugin
(or referred to from the ThoughtDAG-derived visual language). README
screenshots were captured locally from the demo map; no third-party images are
included. If you believe an attribution is missing, please open an issue.
