# Tetris Game

A simple, interactive Tetris game built with vanilla HTML, CSS, and JavaScript.

## Features

- **Classic Tetris Gameplay** - All 7 Tetromino pieces with authentic colors
- **Smooth Controls** - Responsive keyboard controls with fluid block movement
- **Hold Mechanic** - Hold and swap pieces using the H key (one hold per piece)
- **Next Piece Preview** - See what's coming next
- **Ghost Piece** - Semi-transparent preview of where your piece will land
- **Line Clearing** - Clear complete rows with smooth animations
- **Sound Effects** - Audio feedback for stacking blocks and clearing lines
- **Animations** - Fancy animations when blocks stack and lines clear
- **Progressive Difficulty** - Game speeds up as your score increases
- **Score Tracking** - Track your progress with real-time score display

## Controls

- **← →** - Move piece left/right
- **↓** - Slow drop (hold for faster dropping)
- **↑** - Rotate piece
- **Space** - Fast drop (instant drop to bottom)
- **H** - Hold current piece (once per piece)
- **P** - Pause/Resume game
- **Pause Button** - Pause the game
- **New Game Button** - Start a fresh game

## How to Play

1. Open `index.html` in your web browser
2. Use arrow keys to move and rotate falling blocks
3. Complete horizontal lines to clear them and earn points
4. Hold blocks strategically using the H key
5. Watch out! The game speeds up as your score increases
6. Try to get the highest score possible before the blocks reach the top

## Game Mechanics

- **Scoring**:
  - 1 point for each soft drop (↓)
  - 2 points for each fast drop (Space)
  - 100 points for each line cleared
  
- **Difficulty Progression**:
  - Starting speed: 600ms
  - Every 1000 points: Game gets 50ms faster
  - Maximum speed: 150ms
  - Increases smoothly as you play

## Technical Stack

- **HTML5** - Structure and layout
- **CSS3** - Styling with animations and gradients
- **Vanilla JavaScript** - Game logic and controls
- **Web Audio API** - Sound effects

## Files

- `index.html` - Main game structure
- `style.css` - All styling and animations
- `script.js` - Game logic and mechanics

## Browser Compatibility

Works on all modern browsers that support:
- CSS Grid
- Web Audio API
- ES6 JavaScript

## License

Open source - Feel free to use and modify!
