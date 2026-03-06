# WebSocket Testing Playbook

## Backend Socket.IO Testing Requirements

### 1. Connection Lifecycle Testing
- Test successful connection to `/api/socket.io`
- Test connection failure with wrong path
- Test disconnect event fires correctly
- Test connection status tracking
- Verify resource cleanup on disconnect

### 2. Room Management Testing
- Test `join_room` event with valid room_id
- Test `join_room` with missing/invalid room_id
- Test multiple clients in same room
- Test clients in different rooms (messages isolated)
- Test leaving room on disconnect

### 3. Broadcasting & Real-time Sync Testing
- Test `update` event received by all clients in same room
- Test messages NOT received by clients in different rooms
- Test real-time updates propagate immediately

### 4. Error Handling Testing
- Test malformed room_id handling
- Test missing data in events
- Test rapid connect/disconnect cycles
- Test socket connection status checks before emitting

### 5. Multi-user Collaboration Testing
- Test 2+ users in same room receive each other's updates
- Test no data loss with concurrent users
- Test user addition/removal from room

## Playwright Frontend Testing

### 1. Connection & UI State Testing
- Test connection status indicator appears
- Test UI enables/disables features based on connection state

### 2. Real-time Updates in UI
- Test changes from User A appear in User B's browser immediately
- Test optimistic updates render before server confirmation

### 3. Multi-user Collaboration Flow
- Test 2 browsers in same room see each other's edits
- Test room switching between different rooms
