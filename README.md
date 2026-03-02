# TaskFlow

A modern, fast, and feature-rich Task and Note Management application built with Next.js, React, and Supabase. Designed with a premium user interface and seamless user experience.

## ✨ Features

- **Advanced Task Management**: Create, edit, delete, and fluidly reorder tasks using drag-and-drop. Include priorities, deadlines, and markdown notes.
- **Rich Text Notes**: Write and organize ideas in a powerful TipTap-based rich text editor with support for robust formatting, interactive **Tables**, **Image/File Attachments**, and a beautiful reading view.
- **Dedicated Sheets Feature**: A fast, fully-functional spreadsheet interface built into the app. Create multiple sheets, define custom columns, and export data directly to CSV with auto-saving built-in.
- **Authentication**: Secure user authentication powered by Supabase.
- **Guest Mode**: Try out the app instantly without logging in. Your data is safely stored in your browser's local storage.
- **Real-time Sync**: Instant database synchronization across devices for authenticated users via Supabase Realtime.
- **Global Data Caching**: Blazing fast, zero-loading-screen navigation with an optimized global state management context.
- **Responsive Design**: A beautiful, premium UI optimized for desktop, tablet, and mobile viewing.
- **Animations**: Smooth micro-interactions and page transitions using Framer Motion.

## 🚀 Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (React)
- **Styling**: Contextual Styles & Custom CSS for a highly polished, bespoke UI
- **Backend & Database**: [Supabase](https://supabase.com/) (PostgreSQL, Storage & Auth)
- **State Management**: React Context API
- **Rich Text Editor**: [TipTap](https://tiptap.dev/)
- **Data Grids**: [react-data-grid](https://adazzle.github.io/react-data-grid/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [Lucide React](https://lucide.dev/)

## 🛠️ Getting Started

Follow these instructions to get a copy of the project up and running on your local machine.

### Prerequisites

- Node.js (v18 or higher)
- npm, pnpm, or yarn
- A Supabase account and project

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/warlock28/Task-Manager.git
   cd Task-Manager
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   Create a `.env.local` file in the root directory and add your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```

5. **Open the app:**
   Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](https://github.com/warlock28/Task-Manager/issues).

## 📝 License

This project is open-source and available under the [MIT License](LICENSE).
