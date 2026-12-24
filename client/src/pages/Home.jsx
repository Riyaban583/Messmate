
import { Link } from "react-router-dom";
import {
  UtensilsCrossed,
  CalendarDays,
  MessageSquareText,
  Star,
  Users,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";

const features = [
  {
    icon: CalendarDays,
    title: "Digital Mess Menu",
    description:
      "View daily and weekly hostel mess menus anytime, from anywhere.",
  },
  {
    icon: MessageSquareText,
    title: "Student Complaints",
    description:
      "Submit mess-related complaints and track their resolution status.",
  },
  {
    icon: Star,
    title: "Feedback & Ratings",
    description:
      "Share meal ratings and feedback to help improve food quality.",
  },
  {
    icon: ClipboardList,
    title: "Smart Suggestions",
    description:
      "Share ideas and suggestions to make hostel dining better.",
  },
];

const roles = [
  {
    icon: Users,
    title: "Students",
    description:
      "Explore menus, rate meals, submit complaints and share suggestions.",
  },
  {
    icon: UtensilsCrossed,
    title: "Mess Staff",
    description:
      "View mess operations, manage menus and resolve student complaints.",
  },
  {
    icon: ShieldCheck,
    title: "Administrators",
    description:
      "Manage staff, review complaints and monitor mess activities.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-800">
      {/* Public Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="rounded-xl bg-emerald-600 p-2 text-white">
              <UtensilsCrossed size={22} />
            </div>
            <span className="text-xl font-extrabold tracking-tight">
              MessMate
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:py-28">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white px-4 py-2 text-sm font-semibold text-emerald-700">
              <UtensilsCrossed size={16} />
              Smart Campus Dining Management
            </div>

            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-6xl">
              Smarter Mess Management for{" "}
              <span className="text-emerald-600">College Hostels.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 md:text-lg">
              MessMate is a college hostel mess management system that
              connects students, mess staff and administrators through
              digital menus, complaints, feedback and better communication.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
              >
                Get Started <ArrowRight size={18} />
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Login to Portal
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-5 text-sm text-slate-600">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-emerald-600" />
                Student Friendly
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-emerald-600" />
                Easy to Use
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-2xl shadow-emerald-900/10 md:p-9">
              <div className="mb-7 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    Welcome to
                  </p>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    MessMate
                  </h2>
                </div>
                <div className="rounded-2xl bg-emerald-100 p-4 text-emerald-700">
                  <UtensilsCrossed size={30} />
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl bg-emerald-50 p-5">
                  <div className="flex items-center gap-3">
                    <CalendarDays className="text-emerald-700" size={23} />
                    <div>
                      <p className="font-bold text-slate-800">
                        Daily & Weekly Menus
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Check what's on the menu
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-amber-50 p-5">
                  <div className="flex items-center gap-3">
                    <MessageSquareText className="text-amber-700" size={23} />
                    <div>
                      <p className="font-bold text-slate-800">
                        Complaint Management
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Report issues and track resolutions
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-sky-50 p-5">
                  <div className="flex items-center gap-3">
                    <Star className="text-sky-700" size={23} />
                    <div>
                      <p className="font-bold text-slate-800">
                        Student Feedback
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Help improve hostel dining
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="font-bold uppercase tracking-wider text-emerald-600">
            What MessMate Offers
          </p>
          <h2 className="mt-3 text-3xl font-extrabold text-slate-900 md:text-4xl">
            Everything Your Hostel Mess Needs
          </h2>
          <p className="mt-4 leading-7 text-slate-600">
            A centralized platform to simplify everyday hostel mess
            management and communication.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-5 inline-flex rounded-xl bg-emerald-50 p-3 text-emerald-700">
                  <Icon size={25} />
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* User Roles */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-extrabold text-slate-900 md:text-4xl">
              One Platform, Three Roles
            </h2>
            <p className="mt-4 text-slate-600">
              Designed for everyone involved in college hostel mess operations.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {roles.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white p-7 shadow-sm"
                >
                  <div className="mb-5 inline-flex rounded-xl bg-emerald-50 p-3 text-emerald-700">
                    <Icon size={27} />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-3xl bg-emerald-700 px-7 py-14 text-center text-white md:px-16">
          <h2 className="text-3xl font-extrabold md:text-4xl">
            Make Hostel Mess Management Simpler
          </h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-emerald-50">
            Bring students, mess staff and administrators together with
            MessMate.
          </p>
          <Link
            to="/login"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-bold text-emerald-800 transition hover:bg-emerald-50"
          >
            Explore MessMate <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} MessMate. All rights reserved.</p>
          <p>Smart College Hostel Mess Management System</p>
        </div>
      </footer>
    </div>
  );
}
