# Personal Assistant

An autonomous AI-powered personal assistant built with Anthropic's Claude API, featuring email, calendar, and document management integrations.

## Features

- **AI Conversational Interface**: Mobile-friendly chat interface with real-time responses
- **Email Management**: Read, search, and send emails via Gmail integration
- **Calendar Management**: View schedule, create events, and check availability
- **Document Access**: Search and read Google Drive documents
- **Memory System**:
  - Short-term: Session context for current conversation
  - Long-term: User preferences and facts stored in Firestore
  - Episodic: Conversation history with auto-summarization
- **Configurable**: Choose reasoning/task models, manage API keys, and control integrations

## Tech Stack

- **Frontend**: Next.js 14, React 18, TailwindCSS, shadcn/ui
- **Backend**: Next.js API Routes, Anthropic SDK
- **Database**: Firebase Firestore
- **AI**: Claude API (Opus for reasoning, Sonnet/Haiku for tasks)
- **Integrations**: MCP servers for Gmail, Google Drive, Google Calendar

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Anthropic API key
- Firebase project (optional, for persistence)
- Google Cloud project (optional, for MCP integrations)

### Installation

1. Clone the repository:
```bash
cd personal-assistant
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment variables:
```bash
cp .env.example .env.local
```

4. Configure your environment variables in `.env.local`:
```
ANTHROPIC_API_KEY=your_api_key_here
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000)

## Configuration

### API Keys

1. Navigate to Settings (gear icon in chat header)
2. Enter your Anthropic API key
3. Click "Test" to verify the key works
4. Save the configuration

### Firebase Setup (Optional)

For persistent storage of conversations and memory:

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Firestore Database
3. Add your Firebase config to `.env.local`
4. Deploy Firestore rules: `firebase deploy --only firestore:rules`

### Google Integrations (Optional)

For Gmail, Google Drive, and Calendar:

1. Create a project in [Google Cloud Console](https://console.cloud.google.com)
2. Enable Gmail, Drive, and Calendar APIs
3. Create OAuth 2.0 credentials
4. Add credentials to `.env.local`
5. Connect each service in Settings

## Project Structure

```
personal-assistant/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── api/               # API routes
│   │   ├── chat/              # Chat interface
│   │   └── config/            # Settings page
│   ├── components/
│   │   ├── chat/              # Chat UI components
│   │   ├── config/            # Configuration components
│   │   └── ui/                # shadcn/ui components
│   ├── lib/
│   │   ├── agent/             # Agent SDK integration
│   │   ├── firebase/          # Firebase configuration
│   │   ├── memory/            # Memory system
│   │   ├── mcp/               # MCP server integrations
│   │   └── toon/              # TOON format utilities
│   ├── hooks/                 # React hooks
│   └── types/                 # TypeScript types
├── .claude/
│   └── skills/                # Agent skills
└── public/                    # Static assets
```

## Agent Skills

The assistant includes specialized skills for different domains:

- **Email Assistant**: Handles Gmail operations with confirmation workflows
- **Calendar Manager**: Manages scheduling with conflict detection
- **Document Handler**: Searches and summarizes Drive documents

## Memory System

### Short-term Memory
- Maintains context within the current session
- Last 10 messages available for immediate context
- Cleared when session ends

### Long-term Memory
- Stores user preferences, facts, and instructions
- Persisted in Firestore
- Used to personalize responses

### Episodic Memory
- Full conversation history
- Auto-summarization for long conversations
- Searchable by date and topic

## TOON Format

The assistant uses TOON (Token-Oriented Object Notation) for efficient context engineering, achieving ~40% fewer tokens than JSON while maintaining readability.

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linting
npm run lint
```

## License

MIT License - see LICENSE file for details.

## Support

For issues and feature requests, please open an issue on GitHub.
