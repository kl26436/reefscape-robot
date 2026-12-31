# 4206 Robo Vikes: REEFSCAPE robot report

An interactive report on a robot designed for REEFSCAPE, the 2025 FRC game: what to build, why, and how.

**Read it here: https://kl26436.github.io/reefscape-robot/**

You can also [drive the robot](https://kl26436.github.io/reefscape-robot/#drive) with an Xbox controller, a keyboard or a touch screen.

It covers the game strategy, the choice of robot, the design, CAD, math, build steps, wiring and code. The robot is an off-season practice design and has not been built.

## What is in here

- `files/step`: the full robot and each subsystem as STEP
- `files/stl` and `files/dxf`: printed parts and flat parts
- `files/drawings`: drawings as PDF
- `files/lists`: what to buy, fasteners and the CAN map
- The robot code is in [ClaudeBot](https://github.com/kl26436/ClaudeBot)

## Running it yourself

It is plain HTML, CSS and JavaScript with no build step. Serve the folder with any web server, for example `python3 -m http.server`, and open it in a browser.

To put your own team's name, colors and font on it, edit `brand.js`.

## Credits

3D views use [three.js](https://threejs.org) (MIT). The team name is set in SF TransRobotics by ShyFonts, which is listed as free for non-commercial use. The CAD includes vendor models from WCP, Swerve Drive Specialties and AndyMark.
