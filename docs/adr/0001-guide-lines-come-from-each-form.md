# Guide lines come from each form's own surface lines

Hatching that follows the form needs a direction for the strokes at every point. Instead of computing curvature directions (the general method from Praun et al., *Real-Time Hatching*, 2001) or using one fixed angle across the page, each of the four forms supplies its own Guide lines: latitude and longitude rings on the Sphere, rings and verticals on the Cylinder, rings and lines running from the tip to the base on the Cone, and lines parallel to the face edges on the Cube. This is simple, fast on Chromebooks, and matches how an art teacher would draw contour lines on these forms. The lines are then tilted about 45° as the viewer sees them, so they wrap the form diagonally and cross-hatching makes diamonds instead of a grid that copies the form's built-in lines. The Guide lines only set each stroke's direction. The strokes themselves are drawn flat on the page as short marks of even width and spacing, the way Stippling places dots, rather than as a texture stuck to the surface, which bunched up and smeared near the edges of the form. The trade-off is that it only works for forms with clean built-in surface lines: adding an arbitrary model later (a vase, a skull) would need a curvature-based method.

## Considered Options

- **Curvature-based direction field**: works on any model, but needs extra geometry processing and gives noisy directions on flat faces and at sphere poles.
- **One fixed stroke angle on the page**: cheapest, but strokes cannot follow the form, which is the main thing the teacher wants to show. It survives only as the Straight option.
- **Strokes as a texture on the surface**: tried first; the marks bunched up and smeared near the edges of the form and looked stuck to the model.
