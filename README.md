# Sci-Tech-seminar-Game

# Target Tap Challenge

## Description
Target Tap Challenge is a browser-based reflex game built with HTML, CSS, and vanilla JavaScript. Players choose a difficulty, start a 30-second round, and click appearing targets as quickly and accurately as possible to build points before time runs out.

## Features
- Refined interface with clearer layout, timer bar, scoring guide, and round recap
- Difficulty selector with Easy, Medium, and Hard modes
- Start, Pause/Resume, and Reset controls
- Precision scoring based on how close each click is to the center of the target
- Adaptive music that becomes more intense as the timer gets low
- Highest score saved in the browser with `localStorage`
- Live average reaction-time display and hit counter
- Rounds continue after the goal is reached so players can keep pushing for a higher score until time expires

## How To Run
1. Open the project folder.
2. Double-click `index.html`, or open it in any modern web browser.
3. Choose a difficulty.
4. Leave **Adaptive music** on if you want the soundtrack during the round.
5. Press **Start Game** and click the targets as close to the center as possible.
6. If you clear the goal early, keep playing until the timer ends to chase a bigger high score.

## Requirements
- A modern browser such as Chrome, Edge, Firefox, or Safari
- No external dependencies
- No installation steps required
- Audio support is optional and uses the browser's built-in Web Audio API

## File Structure
- `index.html` — main page structure, controls, score panels, and recap section
- `styles.css` — responsive layout, visual styling, timer bar, and target presentation
- `script.js` — game logic, scoring, timers, adaptive audio, and unlimited high-score play
- `README.md` — project overview and run instructions

## Gameplay Rules
- User action: choose a difficulty, optionally enable music, and click targets as they appear.
- System response: the game updates score, hit quality, timer pressure, best score, and reaction stats in real time.
- Success condition: clear the score goal and keep playing until the 30-second round ends to maximize your total score.
