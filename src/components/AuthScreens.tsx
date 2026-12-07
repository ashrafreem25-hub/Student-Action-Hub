import React, { useState } from 'react';
import { ALL_COURSES, CourseName, StudentAccount } from '../types';
import { getStoredAccounts, saveAccount, updateAccountPassword } from '../storage';

interface AuthScreensProps {
  onLoginSuccess: (account: StudentAccount, rememberMe: boolean) => void;
}

type AuthMode = 'login' | 'signup' | 'forgot';

export const AuthScreens: React.FC<AuthScreensProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState('');

  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [program, setProgram] = useState('BSc Business Information Systems');
  const [year, setYear] = useState('Year 2');
  const [selectedCourses, setSelectedCourses] = useState<CourseName[]>([
    'BIS',
    'Database Systems',
    'Finance',
  ]);
  const [signupError, setSignupError] = useState('');

  const [resetEmail, setResetEmail] = useState('');
  const [newPass, setNewPass] = useState('');
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsSubmitting(true);

    setTimeout(() => {
      const accounts = getStoredAccounts();
      const found = accounts.find(
        (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
      );
      setIsSubmitting(false);
      if (!found) {
        setLoginError('Incorrect email or password');
        return;
      }
      onLoginSuccess(found, rememberMe);
    }, 100);
  };

  const fillDemoAccount = (demoEmail: string, demoPass = 'Student123!') => {
    setMode('login');
    setLoginError('');
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  const toggleCourse = (course: CourseName) => {
    setSelectedCourses((prev) =>
      prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course]
    );
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');

    if (!fullName.trim()) {
      setSignupError('Enter your name.');
      return;
    }
    const cleanEmail = signupEmail.trim().toLowerCase();
    if (!cleanEmail.endsWith('@university.edu')) {
      setSignupError('Use a @university.edu email.');
      return;
    }
    if (signupPassword.length < 8 || !/\d/.test(signupPassword)) {
      setSignupError('Use 8+ characters with a number.');
      return;
    }
    if (!program.trim() || !year.trim()) {
      setSignupError('Select program and year.');
      return;
    }
    if (selectedCourses.length < 3) {
      setSignupError('Select at least 3 courses.');
      return;
    }

    const existing = getStoredAccounts();
    if (existing.some((a) => a.email.toLowerCase() === cleanEmail)) {
      setSignupError('Account already exists.');
      return;
    }

    const newStudent: StudentAccount = {
      id: `STU-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      name: fullName.trim(),
      email: cleanEmail,
      password: signupPassword,
      role: 'student',
      program: program.trim(),
      year,
      gpa: 3.4,
      advisor: 'Dr. H. Karimi',
      profileNote: 'Student',
      courses: selectedCourses.map((c) => ({
        course: c,
        mark: 82,
        onTimeRate: 88,
      })),
    };

    saveAccount(newStudent);
    onLoginSuccess(newStudent, true);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    setResetMessage('');

    const cleanEmail = resetEmail.trim().toLowerCase();
    if (!cleanEmail.endsWith('@university.edu')) {
      setResetError('Enter your @university.edu email.');
      return;
    }
    if (newPass.length < 8 || !/\d/.test(newPass)) {
      setResetError('Use 8+ characters with a number.');
      return;
    }

    const updated = updateAccountPassword(cleanEmail, newPass);
    if (!updated) {
      setResetError('Account not found.');
      return;
    }
    setResetMessage('Password updated.');
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text)' }}
    >
      <div className="w-full max-w-md" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        <div className="sah-card" style={{ padding: 'var(--space-6)' }}>
          <div className="mb-5">
            <div
              className="inline-block px-2.5 py-1 rounded font-semibold mb-2"
              style={{
                backgroundColor: 'var(--color-pastel-blue)',
                color: 'var(--color-text)',
                fontSize: 'var(--font-xs)',
              }}
            >
              Student Action Hub
            </div>
            <h1 className="font-semibold" style={{ fontSize: 'var(--font-lg)', color: 'var(--color-text)' }}>
              {mode === 'login' && 'Log in'}
              {mode === 'signup' && 'Create account'}
              {mode === 'forgot' && 'Forgot password'}
            </h1>
          </div>

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {loginError && (
                <div
                  className="p-3 rounded font-semibold flex items-center gap-2"
                  style={{
                    fontSize: 'var(--font-xs)',
                    border: '1px solid var(--color-urgent)',
                    color: 'var(--color-urgent)',
                    backgroundColor: 'var(--color-urgent-bg)',
                  }}
                  role="alert"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--color-urgent)' }}
                  />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1.5" style={{ fontSize: 'var(--font-xs)' }} htmlFor="login-email">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="sah-input w-full"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5" style={{ fontSize: 'var(--font-xs)' }} htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="sah-input w-full"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer" style={{ fontSize: 'var(--font-xs)' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded"
                  />
                  <span>Remember me</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setLoginError('');
                  }}
                  className="font-semibold hover:underline cursor-pointer"
                  style={{ fontSize: 'var(--font-xs)', color: 'var(--color-primary-btn)' }}
                >
                  Forgot password
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="sah-btn-primary w-full cursor-pointer whitespace-nowrap"
                style={{ fontSize: 'var(--font-sm)' }}
              >
                Log in
              </button>

              <div
                className="pt-4 mt-2 flex items-center justify-between"
                style={{ borderTop: '1px solid var(--color-border)', fontSize: 'var(--font-xs)' }}
              >
                <span style={{ color: 'var(--color-muted)' }}>New student?</span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setLoginError('');
                  }}
                  className="font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--color-primary-btn)' }}
                >
                  Create account
                </button>
              </div>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignupSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {signupError && (
                <div
                  className="p-3 rounded font-semibold flex items-center gap-2"
                  style={{
                    fontSize: 'var(--font-xs)',
                    border: '1px solid var(--color-urgent)',
                    color: 'var(--color-urgent)',
                    backgroundColor: 'var(--color-urgent-bg)',
                  }}
                  role="alert"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--color-urgent)' }}
                  />
                  <span>{signupError}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="signup-name">
                  Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name"
                  className="sah-input w-full"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="signup-email">
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="sah-input w-full"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="signup-password">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  required
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="8+ chars with number"
                  className="sah-input w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="signup-program">
                    Program
                  </label>
                  <input
                    id="signup-program"
                    type="text"
                    required
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    className="sah-input w-full"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="signup-year">
                    Year
                  </label>
                  <select
                    id="signup-year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="sah-input w-full"
                  >
                    <option value="Year 1">Year 1</option>
                    <option value="Year 2">Year 2</option>
                    <option value="Year 3">Year 3</option>
                    <option value="Year 4">Year 4</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5" style={{ fontSize: 'var(--font-xs)' }}>
                  <span className="font-semibold">Courses (3+)</span>
                  <span className="tabular-nums" style={{ color: 'var(--color-muted)' }}>
                    {selectedCourses.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ALL_COURSES.map((course) => {
                    const active = selectedCourses.includes(course);
                    return (
                      <button
                        key={course}
                        type="button"
                        onClick={() => toggleCourse(course)}
                        className="px-2.5 py-1.5 rounded text-left transition-colors cursor-pointer truncate"
                        style={{
                          fontSize: 'var(--font-xs)',
                          border: '1px solid var(--color-border)',
                          backgroundColor: active ? 'var(--color-pastel-blue)' : 'var(--color-surface)',
                          color: 'var(--color-text)',
                          fontWeight: active ? 600 : 400,
                        }}
                      >
                        {course}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="sah-btn-primary w-full cursor-pointer whitespace-nowrap"
                style={{ fontSize: 'var(--font-sm)' }}
              >
                Create account
              </button>

              <div
                className="pt-3 mt-2 flex items-center justify-between"
                style={{ borderTop: '1px solid var(--color-border)', fontSize: 'var(--font-xs)' }}
              >
                <span style={{ color: 'var(--color-muted)' }}>Have an account?</span>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setSignupError('');
                  }}
                  className="font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--color-primary-btn)' }}
                >
                  Log in
                </button>
              </div>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {resetError && (
                <div
                  className="p-3 rounded font-semibold flex items-center gap-2"
                  style={{
                    fontSize: 'var(--font-xs)',
                    border: '1px solid var(--color-urgent)',
                    color: 'var(--color-urgent)',
                    backgroundColor: 'var(--color-urgent-bg)',
                  }}
                >
                  <span>{resetError}</span>
                </div>
              )}

              {resetMessage && (
                <div
                  className="p-3 rounded font-semibold flex items-center gap-2"
                  style={{
                    fontSize: 'var(--font-xs)',
                    border: '1px solid var(--color-done)',
                    color: 'var(--color-done)',
                    backgroundColor: 'var(--color-done-bg)',
                  }}
                >
                  <span>{resetMessage}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="reset-email">
                  Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="sara@university.edu"
                  className="sah-input w-full"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" style={{ fontSize: 'var(--font-xs)' }} htmlFor="reset-pass">
                  New password
                </label>
                <input
                  id="reset-pass"
                  type="password"
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="8+ chars with number"
                  className="sah-input w-full"
                />
              </div>

              <button
                type="submit"
                className="sah-btn-primary w-full cursor-pointer whitespace-nowrap"
                style={{ fontSize: 'var(--font-sm)' }}
              >
                Reset password
              </button>

              <div
                className="pt-3 mt-2 flex items-center justify-between"
                style={{ borderTop: '1px solid var(--color-border)', fontSize: 'var(--font-xs)' }}
              >
                <span />
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setResetError('');
                    setResetMessage('');
                  }}
                  className="font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--color-primary-btn)' }}
                >
                  Log in
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Demo accounts box */}
        <div className="sah-card">
          <div className="flex items-center justify-between mb-2" style={{ fontSize: 'var(--font-xs)' }}>
            <span className="font-semibold">Demo accounts</span>
            <span style={{ color: 'var(--color-muted)' }}>Student123!</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <button
              type="button"
              onClick={() => fillDemoAccount('sara@university.edu', 'Student123!')}
              className="sah-card-interactive w-full text-left flex items-center justify-between cursor-pointer"
              style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--font-xs)' }}
            >
              <span className="font-semibold">sara@university.edu</span>
              <span style={{ color: 'var(--color-muted)' }}>Strong</span>
            </button>

            <button
              type="button"
              onClick={() => fillDemoAccount('omar@university.edu', 'Student123!')}
              className="sah-card-interactive w-full text-left flex items-center justify-between cursor-pointer"
              style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--font-xs)' }}
            >
              <span className="font-semibold">omar@university.edu</span>
              <span style={{ color: 'var(--color-muted)' }}>Behind</span>
            </button>

            <button
              type="button"
              onClick={() => fillDemoAccount('lina@university.edu', 'Student123!')}
              className="sah-card-interactive w-full text-left flex items-center justify-between cursor-pointer"
              style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--font-xs)' }}
            >
              <span className="font-semibold">lina@university.edu</span>
              <span style={{ color: 'var(--color-muted)' }}>Focus</span>
            </button>

            <button
              type="button"
              onClick={() => fillDemoAccount('admin@university.edu', 'Admin123!')}
              className="sah-card-interactive w-full text-left flex items-center justify-between cursor-pointer"
              style={{ padding: 'var(--space-2) var(--space-3)', fontSize: 'var(--font-xs)' }}
            >
              <span className="font-semibold">admin@university.edu</span>
              <span style={{ color: 'var(--color-muted)' }}>Admin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
