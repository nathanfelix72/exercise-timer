const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize SQLite database
const db = new sqlite3.Database('./exercise_timer.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database');
        initializeDatabase();
    }
});

// Initialize database tables
function initializeDatabase() {
    // Create routines table
    db.run(`CREATE TABLE IF NOT EXISTS routines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        total_duration INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Create exercises table
    db.run(`CREATE TABLE IF NOT EXISTS exercises (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        routine_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        duration INTEGER NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('exercise', 'break', 'prepare')),
        order_index INTEGER NOT NULL,
        FOREIGN KEY (routine_id) REFERENCES routines (id) ON DELETE CASCADE
    )`);

    console.log('Database tables initialized');
}

// API Routes

// Get all routines with their exercises
app.get('/api/routines', (req, res) => {
    db.all(`
        SELECT r.*, 
               json_group_array(
                   json_object(
                       'id', e.id,
                       'name', e.name,
                       'duration', e.duration,
                       'type', e.type,
                       'order_index', e.order_index
                   )
               ) as exercises
        FROM routines r
        LEFT JOIN exercises e ON r.id = e.routine_id
        GROUP BY r.id
        ORDER BY r.created_at DESC
    `, (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        const routines = rows.map(row => ({
            id: row.id,
            name: row.name,
            totalDuration: row.total_duration,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            exercises: row.exercises ? JSON.parse(row.exercises).filter(ex => ex.id !== null).sort((a, b) => a.order_index - b.order_index) : []
        }));
        
        res.json(routines);
    });
});

// Get a single routine with exercises
app.get('/api/routines/:id', (req, res) => {
    const routineId = req.params.id;
    
    db.get('SELECT * FROM routines WHERE id = ?', [routineId], (err, routine) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (!routine) {
            res.status(404).json({ error: 'Routine not found' });
            return;
        }
        
        db.all('SELECT * FROM exercises WHERE routine_id = ? ORDER BY order_index', [routineId], (err, exercises) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            res.json({
                id: routine.id,
                name: routine.name,
                totalDuration: routine.total_duration,
                createdAt: routine.created_at,
                updatedAt: routine.updated_at,
                exercises: exercises
            });
        });
    });
});

// Create a new routine
app.post('/api/routines', (req, res) => {
    const { name, exercises } = req.body;
    
    if (!name || !exercises || exercises.length === 0) {
        res.status(400).json({ error: 'Name and exercises are required' });
        return;
    }
    
    const totalDuration = exercises.reduce((sum, ex) => sum + ex.duration, 0);
    
    db.run('INSERT INTO routines (name, total_duration) VALUES (?, ?)', 
        [name, totalDuration], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        const routineId = this.lastID;
        
        // Insert exercises
        const exerciseInserts = exercises.map((exercise, index) => {
            return new Promise((resolve, reject) => {
                db.run('INSERT INTO exercises (routine_id, name, duration, type, order_index) VALUES (?, ?, ?, ?, ?)',
                    [routineId, exercise.name, exercise.duration, exercise.type, index],
                    (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
            });
        });
        
        Promise.all(exerciseInserts)
            .then(() => {
                res.json({ 
                    id: routineId, 
                    name, 
                    totalDuration,
                    exercises: exercises.map((ex, idx) => ({ ...ex, order_index: idx }))
                });
            })
            .catch(err => {
                res.status(500).json({ error: err.message });
            });
    });
});

// Update a routine
app.put('/api/routines/:id', (req, res) => {
    const routineId = req.params.id;
    const { name, exercises } = req.body;
    
    if (!name || !exercises || exercises.length === 0) {
        res.status(400).json({ error: 'Name and exercises are required' });
        return;
    }
    
    const totalDuration = exercises.reduce((sum, ex) => sum + ex.duration, 0);
    
    db.run('UPDATE routines SET name = ?, total_duration = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [name, totalDuration, routineId], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        // Delete existing exercises
        db.run('DELETE FROM exercises WHERE routine_id = ?', [routineId], (err) => {
            if (err) {
                res.status(500).json({ error: err.message });
                return;
            }
            
            // Insert new exercises
            const exerciseInserts = exercises.map((exercise, index) => {
                return new Promise((resolve, reject) => {
                    db.run('INSERT INTO exercises (routine_id, name, duration, type, order_index) VALUES (?, ?, ?, ?, ?)',
                        [routineId, exercise.name, exercise.duration, exercise.type, index],
                        (err) => {
                            if (err) reject(err);
                            else resolve();
                        });
                });
            });
            
            Promise.all(exerciseInserts)
                .then(() => {
                    res.json({ 
                        id: routineId, 
                        name, 
                        totalDuration,
                        exercises: exercises.map((ex, idx) => ({ ...ex, order_index: idx }))
                    });
                })
                .catch(err => {
                    res.status(500).json({ error: err.message });
                });
        });
    });
});

// Delete a routine
app.delete('/api/routines/:id', (req, res) => {
    const routineId = req.params.id;
    
    db.run('DELETE FROM routines WHERE id = ?', [routineId], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        if (this.changes === 0) {
            res.status(404).json({ error: 'Routine not found' });
            return;
        }
        
        res.json({ message: 'Routine deleted successfully' });
    });
});

// Serve the frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error(err.message);
        }
        console.log('Database connection closed.');
        process.exit(0);
    });
});