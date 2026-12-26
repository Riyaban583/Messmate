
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
    <div
      className="min-h-screen text-[#1C1917]"
      style={{ backgroundColor: "#FAF9F6" }}
    >
      {/* Public Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#EAE5DC] bg-[#FAF9F6]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="rounded-xl bg-[#C24B27] p-2 text-white">
              <UtensilsCrossed size={22} />
            </div>
            <span className="text-xl font-extrabold tracking-tight">
              MessMate
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-[#57534E] transition hover:bg-[#F4F1EA]"
            >
              Login
            </Link>

            <Link
              to="/register"
              className="rounded-xl bg-[#C24B27] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#A63D1E]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#F4F1EA] via-[#FAF9F6] to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:py-28">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E8D9CE] bg-white px-4 py-2 text-sm font-semibold text-[#C24B27]">
              <UtensilsCrossed size={16} />
              Smart Campus Dining Management
            </div>

            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-[#1C1917] md:text-6xl">
              College Mess Management System for{" "}
              <span className="text-[#C24B27]">
                Smarter Hostel Operations.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-[#57534E] md:text-lg">
              MessMate is a college hostel mess management system that
              connects students, mess staff and administrators through
              digital menus, complaints, feedback and better communication.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#C24B27] px-6 py-3.5 font-semibold text-white shadow-lg shadow-[#C24B27]/20 transition hover:bg-[#A63D1E]"
              >
                Get Started <ArrowRight size={18} />
              </Link>

              <Link
                to="/login"
                className="rounded-xl border border-[#DED7CC] bg-white px-6 py-3.5 font-semibold text-[#1C1917] transition hover:bg-[#F4F1EA]"
              >
                Login to Portal
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-5 text-sm text-[#57534E]">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#0F6E56]" />
                Student Friendly
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#0F6E56]" />
                Easy to Use
              </span>
            </div>
          </div>

          {/* Preview Card */}
          <div className="relative">
            <div className="rounded-3xl border border-[#EAE5DC] bg-white p-6 shadow-2xl shadow-[#1C1917]/5 md:p-9">
              <div className="mb-7 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#A8A29E]">
                    Welcome to
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#1C1917]">
                    MessMate
                  </h2>
                </div>

                <div className="rounded-2xl bg-[#F4F1EA] p-4 text-[#C24B27]">
                  <UtensilsCrossed size={30} />
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl bg-[#FAF9F6] p-5">
                  <div className="flex items-center gap-3">
                    <CalendarDays className="text-[#C24B27]" size={23} />
                    <div>
                      <p className="font-bold text-[#1C1917]">
                        Daily & Weekly Menus
                      </p>
                      <p className="mt-1 text-sm text-[#78716C]">
                        Check what's on the menu
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F4F1EA] p-5">
                  <div className="flex items-center gap-3">
                    <MessageSquareText className="text-[#0F6E56]" size={23} />
                    <div>
                      <p className="font-bold text-[#1C1917]">
                        Complaint Management
                      </p>
                      <p className="mt-1 text-sm text-[#78716C]">
                        Report issues and track resolutions
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF9F6] p-5">
                  <div className="flex items-center gap-3">
                    <Star className="text-[#C24B27]" size={23} />
                    <div>
                      <p className="font-bold text-[#1C1917]">
                        Student Feedback
                      </p>
                      <p className="mt-1 text-sm text-[#78716C]">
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
          <p className="font-bold uppercase tracking-wider text-[#C24B27]">
            What MessMate Offers
          </p>

          <h2 className="mt-3 text-3xl font-extrabold text-[#1C1917] md:text-4xl">
            Everything Your Hostel Mess Needs
          </h2>

          <p className="mt-4 leading-7 text-[#57534E]">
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
                className="rounded-2xl border border-[#EAE5DC] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-5 inline-flex rounded-xl bg-[#F4F1EA] p-3 text-[#C24B27]">
                  <Icon size={25} />
                </div>

                <h3 className="text-lg font-bold text-[#1C1917]">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-[#57534E]">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* User Roles */}
      <section className="bg-[#F4F1EA] py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-extrabold text-[#1C1917] md:text-4xl">
              One Platform, Three Roles
            </h2>

            <p className="mt-4 text-[#57534E]">
              Designed for everyone involved in college hostel mess operations.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {roles.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#EAE5DC] bg-white p-7 shadow-sm"
                >
                  <div className="mb-5 inline-flex rounded-xl bg-[#F4F1EA] p-3 text-[#0F6E56]">
                    <Icon size={27} />
                  </div>

                  <h3 className="text-xl font-bold text-[#1C1917]">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-[#57534E]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>


      {/* How MessMate Works */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <p className="font-bold uppercase tracking-wider text-[#C24B27]">
            Simple Mess Management
          </p>
          <h2 className="mt-3 text-3xl font-extrabold text-[#1C1917] md:text-4xl">
            How MessMate Works
          </h2>
          <p className="mt-4 leading-7 text-[#57534E]">
            MessMate brings students, mess staff and administrators onto one
            platform to make college hostel mess management more organized.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-[#EAE5DC] bg-white p-7">
            <span className="text-3xl font-extrabold text-[#C24B27]">01</span>
            <h3 className="mt-4 text-xl font-bold text-[#1C1917]">
              Students Access Mess Services
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#57534E]">
              Students can check daily and weekly digital mess menus, share
              meal feedback, submit complaints and track their complaint status.
              They can also attach photos or videos to explain an issue.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EAE5DC] bg-white p-7">
            <span className="text-3xl font-extrabold text-[#C24B27]">02</span>
            <h3 className="mt-4 text-xl font-bold text-[#1C1917]">
              Mess Staff Handle Complaints
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#57534E]">
              Mess staff can view student complaints, manage mess-related
              information and update complaint resolutions. Staff can also
              upload photos to show the resolution.
            </p>
          </div>

          <div className="rounded-2xl border border-[#EAE5DC] bg-white p-7">
            <span className="text-3xl font-extrabold text-[#C24B27]">03</span>
            <h3 className="mt-4 text-xl font-bold text-[#1C1917]">
              Administrators Oversee Operations
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#57534E]">
              Administrators oversee mess activities, manage staff and review
              student complaints to support better coordination across the
              college mess system.
            </p>
          </div>
        </div>
      </section>

      {/* Mess Management Features */}
      <section className="bg-[#F4F1EA] px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="font-bold uppercase tracking-wider text-[#C24B27]">
              Digital Campus Solutions
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-[#1C1917] md:text-4xl">
              A Smarter College Mess Management System
            </h2>
            <p className="mt-4 leading-7 text-[#57534E]">
              Manage everyday hostel mess communication through digital menus,
              student feedback and a structured complaint resolution process.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-7">
              <h3 className="text-xl font-bold text-[#1C1917]">
                Digital Hostel Mess Menu
              </h3>
              <p className="mt-3 leading-7 text-[#57534E]">
                Students can access daily and weekly hostel mess menus online.
                A digital mess menu makes meal information easier to find and
                helps students stay informed about planned meals.
              </p>
            </div>

            <div className="rounded-2xl bg-white p-7">
              <h3 className="text-xl font-bold text-[#1C1917]">
                Student Complaint Management
              </h3>
              <p className="mt-3 leading-7 text-[#57534E]">
                Students can report mess-related problems and follow their
                complaint status. Photo and video attachments help communicate
                issues more clearly to the mess staff.
              </p>
            </div>

            <div className="rounded-2xl bg-white p-7">
              <h3 className="text-xl font-bold text-[#1C1917]">
                Feedback and Meal Ratings
              </h3>
              <p className="mt-3 leading-7 text-[#57534E]">
                Students can share meal ratings, feedback and suggestions.
                This gives the mess team useful input about the hostel dining
                experience.
              </p>
            </div>

            <div className="rounded-2xl bg-white p-7">
              <h3 className="text-xl font-bold text-[#1C1917]">
                Staff and Admin Coordination
              </h3>
              <p className="mt-3 leading-7 text-[#57534E]">
                Mess staff can respond to complaints with resolution updates,
                while administrators oversee staff activities and complaint
                management through the platform.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="mx-auto max-w-4xl px-5 py-20">
        <div className="mb-10 text-center">
          <p className="font-bold uppercase tracking-wider text-[#C24B27]">
            FAQs
          </p>
          <h2 className="mt-3 text-3xl font-extrabold text-[#1C1917] md:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 leading-7 text-[#57534E]">
            Learn more about MessMate and how it supports college hostel mess
            operations.
          </p>
        </div>

        <div className="space-y-4">
          <details className="rounded-xl border border-[#EAE5DC] bg-white p-5">
            <summary className="cursor-pointer font-bold text-[#1C1917]">
              What is a college mess management system?
            </summary>
            <p className="mt-3 leading-7 text-[#57534E]">
              A college mess management system helps organize mess-related
              activities such as menu information, student feedback and
              complaint handling. MessMate provides a digital platform for
              students, mess staff and administrators.
            </p>
          </details>

          <details className="rounded-xl border border-[#EAE5DC] bg-white p-5">
            <summary className="cursor-pointer font-bold text-[#1C1917]">
              What can students do using MessMate?
            </summary>
            <p className="mt-3 leading-7 text-[#57534E]">
              Students can view digital mess menus, submit mess-related
              complaints, attach photos or videos, track complaint status,
              rate meals and share suggestions.
            </p>
          </details>

          <details className="rounded-xl border border-[#EAE5DC] bg-white p-5">
            <summary className="cursor-pointer font-bold text-[#1C1917]">
              How does MessMate help mess staff?
            </summary>
            <p className="mt-3 leading-7 text-[#57534E]">
              Mess staff can view student complaints, manage mess-related
              information and share resolution updates, including photos
              showing the resolution.
            </p>
          </details>

          <details className="rounded-xl border border-[#EAE5DC] bg-white p-5">
            <summary className="cursor-pointer font-bold text-[#1C1917]">
              Can administrators oversee mess activities?
            </summary>
            <p className="mt-3 leading-7 text-[#57534E]">
              Yes. MessMate provides administrators with tools to oversee
              mess activities, manage staff and review student complaints.
            </p>
          </details>

          <details className="rounded-xl border border-[#EAE5DC] bg-white p-5">
            <summary className="cursor-pointer font-bold text-[#1C1917]">
              Is MessMate designed for college hostels?
            </summary>
            <p className="mt-3 leading-7 text-[#57534E]">
              Yes. MessMate is designed for college hostel mess operations,
              connecting students, mess staff and administrators through
              digital mess menus, feedback and complaint management.
            </p>
          </details>
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 py-20">
        <div className="mx-auto max-w-5xl rounded-3xl bg-[#C24B27] px-7 py-14 text-center text-white md:px-16">
          <h2 className="text-3xl font-extrabold md:text-4xl">
            Make Hostel Mess Management Simpler
          </h2>

          <p className="mx-auto mt-4 max-w-2xl leading-7 text-[#FCE8DF]">
            Bring students, mess staff and administrators together with
            MessMate.
          </p>

          <Link
            to="/login"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-bold text-[#C24B27] transition hover:bg-[#FAF9F6]"
          >
            Explore MessMate <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EAE5DC] bg-[#FAF9F6] px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-[#78716C] sm:flex-row">
          <p>© {new Date().getFullYear()} MessMate. All rights reserved.</p>
          <p>Smart College Hostel Mess Management System</p>
        </div>
      </footer>
    </div>
  );
}
