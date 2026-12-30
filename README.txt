VIM   /   CZECH ISO 105
Top-print artwork for a full-size QWERTZ keyboard

Choose Phosphor (page 1) or Sandstone (page 2). The A4 design sheets
show the assembled layout. Only the keycaps are included in the artwork.

Interactive 3D preview

The viewer/ folder contains a Three.js model of the 105-key layout.
Switch between Phosphor and Sandstone, rotate the keyboard, and hover
over a key to inspect its print. The case and cap profiles are illustrative.

From the repository root, run these commands with Node.js 22.12 or newer.

    cd viewer
    npm ci
    npm run dev

Run npm run build in viewer/ to create a self-contained dist/index.html.
GitHub Actions builds and deploys the viewer on every push to main.
Select GitHub Actions under Settings > Pages > Source once to enable it.
See viewer/README.md for deployment details and controls.

For the print shop

1. Open the selected folder and its key-index.csv in UTF-8. Each numbered
   SVG contains the legend artwork on a transparent background. All
   letters are vector paths. Match the cap_sRGB field to the keycap
   material or apply that color using your full-coverage template.
   Light legends on dark keys require a process that can reproduce them.

2. Place the SVG artboards at their original size on a 19.05 mm grid.
   The CSV offsets are relative to the upper left corner of the Esc cell.
   They increase to the right and down. Preserve the transparent margins.
   A 1u artboard is 19.05 mm square and the nominal face is 12 mm square.
   For wider keys, each extra unit adds 19.05 mm. The 6.25u spacebar
   is 071.svg. The tall ISO Enter is 041.svg and its lower section
   is 1.25u wide, aligned to the right of the 1.5u top section.

3. Check against the placement PDF at 100% on a 460 x 160 mm page.
   The Esc cell starts 15.6875 mm from the left and 18.0875 mm from
   the top. The colored areas represent nominal top faces. Use the
   actual profile, jig and supplier bleed specifications for production.

4. Proof the Czech accents, Shift labels, homing keys F and J, tall Enter
   and spacebar on the selected blanks. Check fine lines and contrast
   on a physical sample before printing the set. Colors are sRGB targets.

Legend guide

The main glyph gives the unshifted key. Smaller symbols at the right
show Shift. Underlined symbols show selected AltGr combinations.
A small Shift icon precedes the shifted Vim action. Short labels describe
default Vim Normal mode. Some commands take a motion or another key.
For example, d followed by w deletes to the next word. WORD motions
use whitespace boundaries. The two chevrons identify the system keys.

References

Windows Czech layout (KBDCZ, 00000405)
https://kbdlayout.info/KBDCZ/
Vim command index
https://vimhelp.org/index.txt.html#normal-index
