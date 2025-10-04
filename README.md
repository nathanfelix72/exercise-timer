# Exercise Timer App

A modern exercise timer application with SQLite database storage for creating and managing custom workout routines.

## Features

- **Custom Routines**: Create personalized workout routines with exercises, breaks, and preparation phases
- **Quick Breaks**: One-click buttons for 10s, 20s, 30s, and 60s breaks
- **Drag & Drop**: Reorder exercises by dragging them up or down
- **Exercise Editing**: Edit individual exercises or entire routines
- **Visual Timer**: Large, easy-to-read timer with circular progress indicator
- **Audio Notifications**: Optional beep sounds for warnings and transitions
- **SQLite Database**: Persistent storage with proper database structure
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Installation

1. **Clone the repository**:

   ```bash
   git clone <your-repo-url>
   cd exercise-timer
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Start the server**:

   ```bash
   npm start
   ```

   Or for development with auto-restart:

   ```bash
   npm run dev
   ```

4. **Open your browser** and go to `http://localhost:3000`

## API Endpoints

- `GET /api/routines` - Get all routines with exercises
- `GET /api/routines/:id` - Get a specific routine
- `POST /api/routines` - Create a new routine
- `PUT /api/routines/:id` - Update an existing routine
- `DELETE /api/routines/:id` - Delete a routine

## Database Schema

### Routines Table

- `id` - Primary key
- `name` - Routine name
- `total_duration` - Total duration in seconds
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### Exercises Table

- `id` - Primary key
- `routine_id` - Foreign key to routines table
- `name` - Exercise name
- `duration` - Duration in seconds
- `type` - Exercise type (exercise, break, prepare)
- `order_index` - Order within the routine

## Usage

1. **Create a Routine**:
   - Enter a routine name
   - Add exercises with names, durations, and types
   - Use quick break buttons for common break durations
   - Drag exercises to reorder them
   - Save your routine

2. **Start a Workout**:
   - Click "Start Routine" on any saved routine
   - Follow the visual timer and audio cues
   - Use Start/Pause/Skip/Reset controls as needed

3. **Edit Routines**:
   - Click "Edit" on any routine to modify it
   - Click "Edit" on individual exercises within a routine
   - Changes are saved to the SQLite database

## Technologies Used

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js, Express.js
- **Database**: SQLite3
- **Dependencies**: cors for CORS handling

## Development

The application uses a simple REST API architecture:

- Frontend files are served from the `public/` directory
- Backend API handles all database operations
- SQLite database file (`exercise_timer.db`) is created automatically

## License

MIT License
