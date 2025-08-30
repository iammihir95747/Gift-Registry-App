-- Create login activity table
CREATE TABLE login_activity (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    device_id TEXT,
    device_os TEXT,
    device_model TEXT,
    login_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ip_address TEXT,
    session_id TEXT,
    is_current BOOLEAN DEFAULT FALSE
);

-- Create index for faster queries
CREATE INDEX login_activity_user_id ON login_activity (user_id);