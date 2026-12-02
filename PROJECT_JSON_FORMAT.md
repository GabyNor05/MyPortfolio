# Project JSON for "Import from JSON"

Admin → Projects → **Import from JSON**. It opens a filled-in "New project" form so you can check it, add images and press **Save project**. Nothing is saved until you do.

## Always ignored
`id` (a new one is made from the title), `category`, `views`, `createdAt`, `updatedAt`, `hasWires`, `videoOn`, and any field the site does not use. The import tells you what it ignored.

## Fields (only `title` is required)
| Field | Type | Notes |
|---|---|---|
| title | text | required |
| type | text | exactly `UX Design`, `Interactive Development`, `Personal Project` or `Hackathon` (loose hints like "ux" or "dev" are guessed) |
| year | number | |
| tagline | text | one short line |
| shortDescription / fullDescription | text | |
| solution / scenario | text | |
| reflection | text | first person |
| adventure / quest | text | story blocks on the project page |
| role | text | only shown when there is a team |
| status | text | e.g. `Incomplete` |
| hidden | true/false | hide from the site |
| tools | list of text | |
| highlights | list of text | |
| team | list | `"Name"`, `"Name / https://url"` or `{ "name": "...", "url": "..." }`; empty list = no team |
| actions (or links) | list | `{ "label": "Prototype", "url": "https://..." }` or `"Label | url"`; icon is guessed from the url |
| prototype / demo / github / figma | url | shortcuts that become link buttons |
| thumbnail | image path or https url | shown in the project list only |
| gallery | list of image paths/urls | "Project images" |
| wireframes / wireframeNote | list / text | leave empty if there are none |
| video / videoKind | url / `demo` or `mockup` | |
| volumeWarning | true/false | shows the "turn your volume down" pop-up before a prototype |

Image paths like `projects/nia/cover.jpg` must exist in the site (or upload them in the Media tab). `https://` links always work (Cloudinary links are best).

## Example
```json
{
  "title": "Nia",
  "type": "UX Design",
  "year": 2026,
  "tagline": "Your local AI companion.",
  "shortDescription": "A cross-device cognitive companion that protects deep focus.",
  "fullDescription": "…",
  "reflection": "…",
  "tools": ["Figma", "Illustrator"],
  "highlights": ["Zero-cloud, privacy first"],
  "team": [],
  "actions": [{ "label": "Prototype", "url": "https://www.figma.com/proto/…" }],
  "thumbnail": "https://res.cloudinary.com/dzkdg8tfb/image/upload/nia-thumb.png",
  "gallery": ["https://res.cloudinary.com/dzkdg8tfb/image/upload/nia-1.png"],
  "wireframes": [],
  "video": "",
  "videoKind": "demo"
}
```
