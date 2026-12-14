import { useState, type FormEvent, type ReactNode } from 'react';
import { Headset } from 'lucide-react';

export function AuthShell({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Left brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-blue-700 p-12 text-white lg:flex">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-blue-500/30 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 translate-x-1/3 translate-y-1/3 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
            <Headset size={22} />
          </div>
          <span className="text-lg font-semibold">HelpDesk Support Center</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-3xl font-semibold leading-tight">
            Support your customers, together.
          </h1>
          <p className="mt-4 text-blue-100">
            Track tickets, reply to customers, and resolve issues faster — all from one clean,
            modern helpdesk. Customers can follow every update in real time.
          </p>
        </div>
        <p className="relative text-sm text-blue-200">Customer Support &amp; Ticket Management System</p>
      </div>

      {/* Right form panel */}
      <div className="flex w-full flex-col items-center justify-center px-4 py-10 sm:px-8 lg:w-1/2">
        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Headset size={20} />
            </div>
            <span className="text-lg font-semibold text-slate-900">HelpDesk Support Center</span>
          </div>
          <h2 className="text-2xl font-semibold text-slate-900">{title}</h2>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
