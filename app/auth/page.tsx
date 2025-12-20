'use client';

import Link from 'next/link';

export default function AuthPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Google Sheets Authorization
        </h1>
        <p className="text-gray-600 mb-6">
          This app needs access to your Google Sheet. Click the button below to
          authorize access. This is a one-time setup.
        </p>
        <a
          href="/api/auth/login"
          className="block w-full text-center px-4 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Authorize with Google
        </a>
        <Link
          href="/"
          className="block text-center mt-4 text-sm text-gray-600 hover:text-gray-900"
        >
          ← Back to Home
        </Link>
      </div>
    </div>
  );
}


