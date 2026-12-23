import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { LANGUAGE_OPTIONS, type TranslationBundle } from '../i18n/translations';
import { isRtlLanguage, type Language, type UserRole } from '../utils/celebration';

export interface AuthSession {
  token: string;
  role: UserRole;
  username: string;
  displayName: string;
}

interface LoginGateProps {
  t: TranslationBundle;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onAuthenticated: (session: AuthSession) => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({
  t,
  lang,
  onChangeLang,
  onAuthenticated,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('friend');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const isRtl = isRtlLanguage(lang);
  const needsName = selectedRole === 'friend' || selectedRole === 'relative';

  const handleRoleSwitch = (role: UserRole) => {
    setSelectedRole(role);
    setError('');
    if (role === 'owner') {
      setDisplayName('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = displayName.trim();
    const trimmedUser = username.trim().toLowerCase();
    const trimmedPassword = password.trim();
    const isOwnerAttempt = selectedRole === 'owner' || trimmedUser === 'owner';

    if (!trimmedUser || !trimmedPassword) {
      setError(t.gate.errorMissingFields);
      return;
    }
    if (!isOwnerAttempt && selectedRole === 'friend' && !trimmedName) {
      setError(t.gate.errorMissingFriendName);
      return;
    }
    if (!isOwnerAttempt && selectedRole === 'relative' && !trimmedName) {
      setError(t.gate.errorMissingRelativeName);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUser,
          password: trimmedPassword,
          displayName: !isOwnerAttempt && needsName ? trimmedName : undefined,
        }),
      });
      let data: Record<string, unknown> = {};
      try {
        data = (await response.json()) as Record<string, unknown>;
      } catch {
        setError(t.gate.errorNetwork);
        return;
      }
      if (!response.ok) {
        if (response.status === 400 && typeof data.error === 'string' && data.error) {
          setError(data.error);
        } else if (response.status === 401) {
          setError(t.gate.errorInvalid);
        } else {
          setError(typeof data.error === 'string' && data.error ? data.error : t.gate.errorNetwork);
        }
        return;
      }

      const rawRole = data.role;
      const token = typeof data.token === 'string' ? data.token : '';
      if (
        !token ||
        (rawRole !== 'friend' && rawRole !== 'relative' && rawRole !== 'owner')
      ) {
        setError(t.gate.errorInvalid);
        return;
      }

      onAuthenticated({
        token,
        role: rawRole,
        username: String(data.username ?? trimmedUser),
        displayName:
          typeof data.displayName === 'string' && data.displayName.trim()
            ? data.displayName.trim()
            : rawRole === 'owner'
              ? 'Sevinch opa'
              : trimmedName,
      });
      setPassword('');
    } catch {
      setError(t.gate.errorNetwork);
    } finally {
      setLoading(false);
    }
  };

  const roles: Array<{ key: UserRole; label: string }> = [
    { key: 'friend', label: t.gate.roleFriend },
    { key: 'relative', label: t.gate.roleRelative },
    { key: 'owner', label: t.gate.roleOwner },
  ];

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className="min-h-[100dvh] w-full bg-[#FDF9F8] islamic-lattice-bg relative flex flex-col justify-between overflow-x-clip"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#FFFBFB]/92 via-[#FCF4F6]/86 to-[#F7ECEF]/90"
      />

      {/* Top minimal bar with Brand + 5-Language Switcher */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 flex flex-wrap items-center justify-between gap-4">
        <span className="font-display text-2xl font-semibold tracking-tight text-[#3A2229] whitespace-nowrap">
          {t.brandTitle}
        </span>

        <div
          role="group"
          aria-label="Language"
          className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-white/90 border border-[#EAD9DE] backdrop-blur-sm"
        >
          {LANGUAGE_OPTIONS.map((option) => (
            <button
              key={option.code}
              type="button"
              onClick={() => onChangeLang(option.code)}
              aria-pressed={lang === option.code}
              title={option.label}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] ${
                lang === option.code
                  ? 'bg-[#9D4463] text-white'
                  : 'text-[#6B4A54] hover:text-[#3A2229]'
              }`}
            >
              {option.short}
            </button>
          ))}
        </div>
      </header>

      {/* Main Split Editorial Gate Card */}
      <main className="relative z-20 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="w-full grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white border border-[#E6CFD6] shadow-[0_24px_64px_-28px_rgba(92,42,58,0.18)]"
        >
          {/* Left Visual Column — Natural Editorial Pink Rose & Modest Framing */}
          <div className="hidden lg:block lg:col-span-5 relative bg-[#F5E6EA] overflow-hidden">
            {!imgFailed ? (
              <img
                src="/src/assets/images/pink_rose_wrapped_clean_1797837835176.jpg"
                alt="Fresh blush pink garden roses wrapped in ivory linen with a soft silk ribbon"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-10 bg-gradient-to-br from-[#FAF0F3] to-[#EDD5DD]">
                <span className="font-display text-3xl text-[#9D4463]">{t.brandTitle}</span>
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2E1920]/78 via-[#2E1920]/26 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-8 text-white">
              <p className="font-arabic text-xl text-[#F7E5C8] mb-2" lang="ar">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
              <p className="font-display text-3xl font-medium leading-tight">
                {t.brandTitle}
              </p>
              <p className="text-xs tracking-wide text-white/85 mt-1.5">
                {t.hero.portraitCaption}
              </p>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7 p-7 sm:p-11 lg:p-12 flex flex-col justify-center">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-[#9D4463] mb-3">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.gate.kicker}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-[#3A2229] leading-tight mb-2">
              {t.gate.title}
            </h1>
            <p className="text-sm sm:text-[15px] text-[#6B4A54] leading-relaxed mb-7 max-w-lg">
              {t.gate.subtitle}
            </p>

            {/* Role Selector */}
            <div
              role="tablist"
              aria-label="Account role"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#FAF2F4] border border-[#EAD9DE] mb-6"
            >
              {roles.map((role) => (
                <button
                  key={role.key}
                  type="button"
                  role="tab"
                  aria-selected={selectedRole === role.key}
                  onClick={() => handleRoleSwitch(role.key)}
                  className={`px-2 py-2.5 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap overflow-hidden text-ellipsis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] ${
                    selectedRole === role.key
                      ? 'bg-white text-[#3A2229] shadow-sm font-semibold'
                      : 'text-[#6B4A54] hover:text-[#3A2229]'
                  }`}
                >
                  {role.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {needsName && (
                <div>
                  <label
                    htmlFor="gate-display-name"
                    className="block text-sm font-medium text-[#3A2229] mb-1.5"
                  >
                    {selectedRole === 'relative'
                      ? t.gate.nameLabelRelative
                      : t.gate.nameLabelFriend}
                  </label>
                  <input
                    id="gate-display-name"
                    type="text"
                    maxLength={80}
                    autoComplete="name"
                    placeholder={
                      selectedRole === 'relative'
                        ? t.gate.namePlaceholderRelative
                        : t.gate.namePlaceholderFriend
                    }
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (error) setError('');
                    }}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DEC9D0] bg-[#FDF9F8] text-[#3A2229] text-sm focus:outline-none focus:ring-2 focus:ring-[#9D4463] focus:border-transparent"
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="gate-username"
                    className="block text-sm font-medium text-[#3A2229] mb-1.5"
                  >
                    {t.gate.usernameLabel}
                  </label>
                  <input
                    id="gate-username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DEC9D0] bg-[#FDF9F8] text-[#3A2229] text-sm focus:outline-none focus:ring-2 focus:ring-[#9D4463] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="gate-password"
                    className="block text-sm font-medium text-[#3A2229] mb-1.5"
                  >
                    {t.gate.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="gate-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError('');
                      }}
                      className={`w-full py-2.5 rounded-xl border border-[#DEC9D0] bg-[#FDF9F8] text-[#3A2229] text-sm focus:outline-none focus:ring-2 focus:ring-[#9D4463] focus:border-transparent ${
                        isRtl ? 'pl-11 pr-4' : 'pr-11 pl-4'
                      }`}
                      required
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className={`absolute top-1/2 -translate-y-1/2 p-1.5 text-[#7E5B65] hover:text-[#3A2229] ${
                        isRtl ? 'left-2' : 'right-2'
                      }`}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  data-testid="login-error"
                  className="rounded-xl bg-[#FDF0F3] border border-[#E5B8C6] px-4 py-3 text-sm text-[#8E2A48]"
                >
                  {error}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#9D4463] text-white text-sm font-semibold hover:bg-[#853652] disabled:opacity-60 transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] focus-visible:ring-offset-2"
                >
                  {loading ? t.gate.entering : t.gate.enterButton}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </main>

      <div className="relative z-20 h-6" aria-hidden="true" />
    </div>
  );
};
