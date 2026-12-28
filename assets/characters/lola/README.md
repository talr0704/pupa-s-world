# Lola – rig and animation editor

Run with a local web server so the JSON and PNG files load:

```bash
python3 -m http.server 8000
```

Open http://localhost:8000/ in a browser. VS Code Live Server also works.

## Edit pivots

Select a layer from the list, switch to **עריכת ציר**, and drag the orange pivot marker. You can also enter precise X/Y pivot coordinates. The rest image stays in place while you move its pivot. Use **סיבוב בדיקה** to see its rotation about that point. In **הזזת איבר** mode, moving an image moves its pivot by the same distance.

## Preview and create animations

Use the animation menu for the included idle, wave and bounce clips. Play, pause, stop, scrub the timeline, change speed or enable a loop. To make a new animation, choose **אנימציה שלי**, select a part, scrub to a time, enter its X/Y translation and rotation, and save the frame. Repeat at other times and for other parts. The timeline interpolates between saved frames. The test rotation is a temporary preview and is not written to animation frames.

Download the updated rig with **הורדת JSON למיקומים ולצירים**, and download your animation separately with **הורדת אנימציה**. Keep the PNG assets next to the exported rig. The editable custom animation lives in this browser tab until you download it; reopening the page loads a new blank custom animation.
