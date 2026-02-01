# WhatsApp Clone - Full Stack Application

A modern messaging and calling application built with Next.js, Node.js, and WebRTC.

## Features

- **Email-based Authentication**: OTP verification for signup and login
- **Real-time Messaging**: Instant text messaging with WebSocket support
- **Media Sharing**: Send images, videos, and voice messages
- **Voice & Video Calling**: WebRTC-based peer-to-peer calling
- **Contact Management**: Add and manage contacts by phone number
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Online Status**: See when contacts are online/offline

## Tech Stack

### Frontend
- Next.js 14+ (React)
- TypeScript
- Tailwind CSS
- Socket.IO Client
- Simple Peer (WebRTC)

### Backend
- Node.js with Express
- MongoDB
- Socket.IO
- JWT Authentication
- Multer (File uploads)

## Installation

### Backend Setup

1. Navigate to backend directory:
\`\`\`bash
cd backend
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Create `.env` file:
\`\`\`env
MONGODB_URI=mongodb://localhost:27017/whatsapp-clone
JWT_SECRET=your_jwt_secret_key
PORT=5000
FRONTEND_URL=http://localhost:3000
\`\`\`

4. Start the server:
\`\`\`bash
npm run dev
\`\`\`

### Frontend Setup

1. Install dependencies:
\`\`\`bash
npm install
\`\`\`

2. Create `.env.local` file:
\`\`\`env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
\`\`\`

3. Start the development server:
\`\`\`bash
npm run dev
\`\`\`

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Usage

1. **Sign Up**: Enter your phone number and verify with OTP
2. **Add Contacts**: Search and add contacts by their phone number
3. **Start Messaging**: Select a contact and start chatting
4. **Share Media**: Use the attachment button to share images, videos, or voice messages
5. **Make Calls**: Click the phone or video icon to initiate calls

## Project Structure

\`\`\`
whatsapp-clone/
├── app/
│   ├── auth/
│   │   ├── login/
│   │   └── signup/
│   ├── chat/
│   │   └── [userId]/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/
│   │   ├── otp-input.tsx
│   │   └── phone-input.tsx
│   └── chat/
│       ├── add-contact-modal.tsx
│       ├── call-modal.tsx
│       ├── chat-window.tsx
│       ├── contact-item.tsx
│       ├── contact-list.tsx
│       ├── incoming-call-modal.tsx
│       ├── media-picker.tsx
│       ├── message-input.tsx
│       ├── message-list.tsx
│       └── sidebar.tsx
├── lib/
│   ├── socket.ts
│   └── webrtc.ts
└── backend/
    ├── models/
    │   ├── Call.js
    │   ├── Message.js
    │   └── User.js
    ├── routes/
    │   ├── auth.js
    │   ├── calls.js
    │   ├── messages.js
    │   ├── upload.js
    │   └── users.js
    ├── server.js
    └── package.json
\`\`\`

## API Endpoints

### Authentication
- `POST /api/auth/send-otp` - Send OTP to phone number
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - Login with OTP

### Users
- `GET /api/users/profile` - Get user profile
- `GET /api/users/search/:phoneNumber` - Search user by phone
- `POST /api/users/add-contact` - Add contact
- `GET /api/users/contacts` - Get all contacts
- `PUT /api/users/profile` - Update profile

### Messages
- `POST /api/messages/send` - Send message
- `GET /api/messages/conversation/:userId` - Get conversation
- `PUT /api/messages/mark-read/:messageId` - Mark message as read

### Calls
- `POST /api/calls/initiate` - Initiate call
- `PUT /api/calls/end/:callId` - End call
- `GET /api/calls/history` - Get call history

### Upload
- `POST /api/upload` - Upload file
- `GET /api/uploads/:filename` - Download file

## Real-time Events (Socket.IO)

- `user-online` - User comes online
- `user-status` - User status changed
- `send-message` - Send message
- `receive-message` - Receive message
- `call-user` - Initiate call
- `incoming-call` - Incoming call notification
- `call-answer` - Answer call
- `call-reject` - Reject call
- `ice-candidate` - ICE candidate for WebRTC

## Security Features

- JWT-based authentication
- OTP verification for signup/login
- Row-level security with MongoDB
- Password hashing with bcryptjs
- CORS protection
- Input validation

## Future Enhancements

- Group messaging
- Message encryption
- User profiles with avatars
- Message reactions
- Call recording
- Message search
- Dark mode toggle
- Push notifications

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
\`\`\`

```json file="" isHidden
