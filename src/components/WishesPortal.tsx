import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Flower2,
  Gift,
  Heart,
  LogOut,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';
import {
  canViewPrivateDashboard,
  filterAndSortGifts,
  filterAndSortWishes,
  formatWishTimestamp,
  GIFT_KEYS,
  isRtlLanguage,
  upsertGiftById,
  upsertWishById,
  validateGiftInput,
  validateWishInput,
  type GiftKey,
  type GiftRecord,
  type Language,
  type WishCategory,
  type WishRecord,
} from '../utils/celebration';
import { subscribeToRealtimeEvents } from '../utils/realtime';
import type { AuthSession } from './LoginGate';

interface WishesPortalProps {
  t: TranslationBundle;
  lang: Language;
  session: AuthSession;
  onLogout: () => void;
}

const GIFT_ICON_MAP: Record<GiftKey, React.FC<{ className?: string }>> = {
  rose_bouquet: Flower2,
  silk_hijab: Sparkles,
  golden_tasbih: Heart,
  duas_keepsake: BookOpen,
};

export const WishesPortal: React.FC<WishesPortalProps> = ({
  t,
  lang,
  session,
  onLogout,
}) => {
  const isOwner = canViewPrivateDashboard(session.role);
  const isRtl = isRtlLanguage(lang);

  // Visitor portal tab: Wish or Gift
  const [portalTab, setPortalTab] = useState<'wish' | 'gift'>('wish');

  // Wish form state
  const [senderName, setSenderName] = useState(isOwner ? '' : session.displayName);
  const [wishMessage, setWishMessage] = useState('');
  const [wishError, setWishError] = useState('');
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishSuccess, setWishSuccess] = useState(false);

  // Gift form state
  const [giftSenderName, setGiftSenderName] = useState(isOwner ? '' : session.displayName);
  const [selectedGift, setSelectedGift] = useState<GiftKey>('rose_bouquet');
  const [giftNote, setGiftNote] = useState('');
  const [giftError, setGiftError] = useState('');
  const [giftSubmitting, setGiftSubmitting] = useState(false);
  const [giftSuccess, setGiftSuccess] = useState(false);

  // Keep pre-filled sender names in sync if session changes
  useEffect(() => {
    if (!isOwner) {
      setSenderName(session.displayName);
      setGiftSenderName(session.displayName);
    }
  }, [session.displayName, isOwner]);

  // Owner Private Dashboard state
  const [dashboardTab, setDashboardTab] = useState<'wishes' | 'gifts'>('wishes');
  const [serverWishes, setServerWishes] = useState<WishRecord[]>([]);
  const [serverGifts, setServerGifts] = useState<GiftRecord[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [filterCategory, setFilterCategory] = useState<'all' | WishCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchOwnerData = useCallback(async (token: string, options?: { silent?: boolean }) => {
    const isSilent = Boolean(options?.silent);
    if (!isSilent) {
      setDashboardLoading(true);
      setDashboardError('');
    }
    try {
      const [wishesRes, giftsRes] = await Promise.all([
        fetch('/api/wishes', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/gifts', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (!mountedRef.current) return;
      if (wishesRes.status === 401 || giftsRes.status === 401) {
        onLogout();
        return;
      }

      let wishesJson: Record<string, unknown> = {};
      let giftsJson: Record<string, unknown> = {};
      try {
        wishesJson = (await wishesRes.json()) as Record<string, unknown>;
        giftsJson = (await giftsRes.json()) as Record<string, unknown>;
      } catch {
        if (!isSilent && mountedRef.current) {
          setDashboardError(t.gate.errorNetwork);
        }
        return;
      }

      if (!mountedRef.current) return;
      if (!wishesRes.ok) {
        if (!isSilent) {
          setDashboardError(
            typeof wishesJson.error === 'string' ? wishesJson.error : t.gate.errorNetwork,
          );
        }
        return;
      }
      if (!giftsRes.ok) {
        if (!isSilent) {
          setDashboardError(
            typeof giftsJson.error === 'string' ? giftsJson.error : t.gate.errorNetwork,
          );
        }
        return;
      }

      setDashboardError('');
      setServerWishes(Array.isArray(wishesJson.wishes) ? (wishesJson.wishes as WishRecord[]) : []);
      setServerGifts(Array.isArray(giftsJson.gifts) ? (giftsJson.gifts as GiftRecord[]) : []);
    } catch {
      if (!isSilent && mountedRef.current) {
        setDashboardError(t.gate.errorNetwork);
      }
    } finally {
      if (!isSilent && mountedRef.current) {
        setDashboardLoading(false);
      }
    }
  }, [onLogout, t.gate.errorNetwork]);

  // Initial load + true real-time SSE stream for Sevinch opa's private dashboard
  useEffect(() => {
    if (!isOwner) return;
    void fetchOwnerData(session.token);

    const unsubscribe = subscribeToRealtimeEvents({
      token: session.token,
      onEvent: (event) => {
        if (!mountedRef.current) return;
        if (event.type === 'wish:created' && event.wish) {
          setServerWishes((prev) => upsertWishById(prev, event.wish));
        } else if (event.type === 'gift:created' && event.gift) {
          setServerGifts((prev) => upsertGiftById(prev, event.gift));
        }
      },
      onReconnect: () => {
        if (mountedRef.current) {
          void fetchOwnerData(session.token, { silent: true });
        }
      },
      onUnauthorized: () => {
        if (mountedRef.current) {
          onLogout();
        }
      },
    });

    return unsubscribe;
  }, [isOwner, session.token, fetchOwnerData, onLogout]);

  const handleWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWishError('');

    const validation = validateWishInput(senderName, wishMessage);
    if (!validation.valid) {
      if (validation.errorKey === 'empty_name') {
        setWishError(t.portal.validationEmptyName);
      } else if (validation.errorKey === 'empty_message') {
        setWishError(t.portal.validationEmptyMessage);
      } else {
        setWishError(t.portal.validationTooLong);
      }
      return;
    }

    setWishSubmitting(true);
    try {
      const res = await fetch('/api/wishes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          senderName: validation.sanitizedName,
          message: validation.sanitizedMessage,
        }),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      let data: Record<string, unknown> = {};
      try {
        data = (await res.json()) as Record<string, unknown>;
      } catch {
        setWishError(t.gate.errorNetwork);
        return;
      }
      if (!res.ok) {
        setWishError(typeof data.error === 'string' ? data.error : t.gate.errorNetwork);
        return;
      }

      setWishMessage('');
      setWishSuccess(true);
    } catch {
      setWishError(t.gate.errorNetwork);
    } finally {
      setWishSubmitting(false);
    }
  };

  const handleGiftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGiftError('');

    const validation = validateGiftInput(giftSenderName, selectedGift, giftNote);
    if (!validation.valid) {
      if (validation.errorKey === 'empty_name') {
        setGiftError(t.portal.validationEmptyName);
      } else if (validation.errorKey === 'empty_note') {
        setGiftError(t.portal.validationEmptyNote);
      } else {
        setGiftError(t.portal.validationTooLong);
      }
      return;
    }

    setGiftSubmitting(true);
    try {
      const res = await fetch('/api/gifts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.token}`,
        },
        body: JSON.stringify({
          senderName: validation.sanitizedName,
          giftKey: selectedGift,
          note: validation.sanitizedNote,
        }),
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      let data: Record<string, unknown> = {};
      try {
        data = (await res.json()) as Record<string, unknown>;
      } catch {
        setGiftError(t.gate.errorNetwork);
        return;
      }
      if (!res.ok) {
        setGiftError(typeof data.error === 'string' ? data.error : t.gate.errorNetwork);
        return;
      }

      setGiftNote('');
      setGiftSuccess(true);
    } catch {
      setGiftError(t.gate.errorNetwork);
    } finally {
      setGiftSubmitting(false);
    }
  };

  const filteredWishes = useMemo(
    () => filterAndSortWishes(serverWishes, filterCategory, searchQuery),
    [serverWishes, filterCategory, searchQuery],
  );

  const filteredGifts = useMemo(
    () => filterAndSortGifts(serverGifts, filterCategory, searchQuery),
    [serverGifts, filterCategory, searchQuery],
  );

  const friendsCount = useMemo(() => {
    const wishFriends = serverWishes.filter((w) => w.category === 'Dugona').length;
    const giftFriends = serverGifts.filter((g) => g.category === 'Dugona').length;
    return wishFriends + giftFriends;
  }, [serverWishes, serverGifts]);

  const relativesCount = useMemo(() => {
    const wishRel = serverWishes.filter((w) => w.category === 'Qarindosh').length;
    const giftRel = serverGifts.filter((g) => g.category === 'Qarindosh').length;
    return wishRel + giftRel;
  }, [serverWishes, serverGifts]);

  return (
    <section
      id="portal"
      className="py-16 lg:py-24 bg-[#FDF9F8]/85 islamic-lattice-bg border-b border-[#EAD9DE]"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Friend or Relative Experience: Send Wish AND Send Gift */}
        {!isOwner && (
          <div className="max-w-2xl mx-auto rounded-2xl bg-white border border-[#E5CFD5] p-7 sm:p-10 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 mb-6 border-b border-[#EAD9DE]">
              <div>
                <p className="text-xs font-semibold tracking-widest text-[#9D4463]">
                  {session.role === 'relative'
                    ? t.portal.roleRelativeName
                    : t.portal.roleFriendName}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#3A2229] mt-1">
                  {portalTab === 'wish' ? t.portal.wishesTitle : t.portal.giftTitle}
                </h2>
              </div>

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#DEC9D0] text-xs font-medium text-[#6B4A54] hover:text-[#3A2229] hover:bg-[#FDF9F8] transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.nav.signOut}</span>
              </button>
            </div>

            {/* Segmented Tab Switch: Wish vs Gift */}
            <div
              role="tablist"
              aria-label="Send wish or gift"
              className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FAF2F4] border border-[#EAD9DE] mb-7"
            >
              <button
                type="button"
                role="tab"
                aria-selected={portalTab === 'wish'}
                onClick={() => setPortalTab('wish')}
                className={`px-3 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                  portalTab === 'wish'
                    ? 'bg-white text-[#3A2229] shadow-sm font-semibold'
                    : 'text-[#6B4A54] hover:text-[#3A2229]'
                }`}
              >
                {t.portal.tabWish}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={portalTab === 'gift'}
                onClick={() => setPortalTab('gift')}
                className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-all whitespace-nowrap ${
                  portalTab === 'gift'
                    ? 'bg-white text-[#3A2229] shadow-sm font-semibold'
                    : 'text-[#6B4A54] hover:text-[#3A2229]'
                }`}
              >
                <Gift className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.portal.tabGift}</span>
              </button>
            </div>

            {portalTab === 'wish' ? (
              wishSuccess ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  data-testid="wish-success-banner"
                  className="rounded-2xl bg-[#FDF5F7] border border-[#E8C5D0] p-8 text-center"
                >
                  <p className="font-display text-3xl font-semibold text-[#9D4463] mb-3">
                    {t.portal.successMessage}
                  </p>
                  <p className="text-sm text-[#5E414A] mb-6">{t.portal.wishesSubtitle}</p>
                  <button
                    type="button"
                    onClick={() => setWishSuccess(false)}
                    className="px-6 py-2.5 rounded-xl bg-[#9D4463] text-white text-sm font-medium hover:bg-[#853652] transition-colors"
                  >
                    {t.portal.sendAnother}
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleWishSubmit} className="space-y-5" noValidate>
                  <p className="text-sm text-[#6B4A54]">{t.portal.wishesSubtitle}</p>

                  <div>
                    <label
                      htmlFor="wish-sender-name"
                      className="block text-sm font-medium text-[#3A2229] mb-1.5"
                    >
                      {session.role === 'relative'
                        ? t.portal.relativeNameLabel
                        : t.portal.friendNameLabel}
                    </label>
                    <input
                      id="wish-sender-name"
                      type="text"
                      maxLength={80}
                      placeholder={t.portal.namePlaceholder}
                      value={senderName}
                      onChange={(e) => {
                        setSenderName(e.target.value);
                        if (wishError) setWishError('');
                      }}
                      className="w-full px-4 py-2.5 rounded-xl border border-[#DEC9D0] bg-[#FDF9F8] text-[#3A2229] text-sm focus:outline-none focus:ring-2 focus:ring-[#9D4463] focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wish-message-input"
                      className="block text-sm font-medium text-[#3A2229] mb-1.5"
                    >
                      {t.portal.wishesTitle}
                    </label>
                    <textarea
                      id="wish-message-input"
                      rows={5}
                      maxLength={1200}
                      placeholder={t.portal.messagePlaceholder}
                      value={wishMessage}
                      onChange={(e) => {
                        setWishMessage(e.target.value);
                        if (wishError) setWishError('');
                      }}
                      className="w-full px-4 py-3 rounded-xl border border-[#DEC9D0] bg-[#FDF9F8] text-[#3A2229] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#9D4463] focus:border-transparent"
                      required
                    />
                  </div>

                  {wishError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-[#FDF0F3] border border-[#E5B8C6] px-4 py-3 text-sm text-[#8E2A48]"
                    >
                      {wishError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={wishSubmitting}
                    className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#9D4463] text-white text-sm font-semibold hover:bg-[#853652] disabled:opacity-60 transition-colors shadow-sm"
                  >
                    {wishSubmitting ? t.portal.submitting : t.portal.submitButton}
                  </button>
                </form>
              )
            ) : giftSuccess ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                data-testid="gift-success-banner"
                className="rounded-2xl bg-[#FDF5F7] border border-[#E8C5D0] p-8 text-center"
              >
                <p className="font-display text-3xl font-semibold text-[#9D4463] mb-3">
                  {t.portal.giftSuccessMessage}
                </p>
                <p className="text-sm text-[#5E414A] mb-6">{t.portal.giftSubtitle}</p>
                <button
                  type="button"
                  onClick={() => setGiftSuccess(false)}
                  className="px-6 py-2.5 rounded-xl bg-[#9D4463] text-white text-sm font-medium hover:bg-[#853652] transition-colors"
                >
                  {t.portal.sendAnotherGift}
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleGiftSubmit} className="space-y-5" noValidate>
                <p className="text-sm text-[#6B4A54]">{t.portal.giftSubtitle}</p>

                <div>
                  <label
                    htmlFor="gift-sender-name"
                    className="block text-sm font-medium text-[#3A2229] mb-1.5"
                  >
                    {session.role === 'relative'
                      ? t.portal.relativeNameLabel
                      : t.portal.friendNameLabel}
                  </label>
                  <input
                    id="gift-sender-name"
                    type="text"
                    maxLength={80}
                    placeholder={t.portal.namePlaceholder}
                    value={giftSenderName}
                    onChange={(e) => {
                      setGiftSenderName(e.target.value);
                      if (giftError) setGiftError('');
                    }}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#DEC9D0] bg-[#FDF9F8] text-[#3A2229] text-sm focus:outline-none focus:ring-2 focus:ring-[#9D4463] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <p className="text-sm font-medium text-[#3A2229] mb-2.5">
                    {t.portal.giftChooseLabel}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {GIFT_KEYS.map((key) => {
                      const Icon = GIFT_ICON_MAP[key];
                      const active = selectedGift === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSelectedGift(key)}
                          aria-pressed={active}
                          className={`rounded-xl border p-4 text-start transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D4463] ${
                            active
                              ? 'border-[#9D4463] bg-[#FDF4F7] shadow-sm'
                              : 'border-[#E6D4DA] bg-[#FDF9F8] hover:border-[#CFA9B5]'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <Icon
                              className={`w-5 h-5 mt-0.5 shrink-0 ${
                                active ? 'text-[#9D4463]' : 'text-[#8F6B76]'
                              }`}
                            />
                            <div>
                              <p className="text-sm font-semibold text-[#3A2229]">
                                {t.gifts[key].title}
                              </p>
                              <p className="text-xs text-[#6B4A54] mt-0.5">
                                {t.gifts[key].description}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="gift-note-input"
                    className="block text-sm font-medium text-[#3A2229] mb-1.5"
                  >
                    {t.portal.giftNoteLabel}
                  </label>
                  <textarea
                    id="gift-note-input"
                    rows={3}
                    maxLength={400}
                    placeholder={t.portal.giftNotePlaceholder}
                    value={giftNote}
                    onChange={(e) => {
                      setGiftNote(e.target.value);
                      if (giftError) setGiftError('');
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-[#DEC9D0] bg-[#FDF9F8] text-[#3A2229] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#9D4463] focus:border-transparent"
                    required
                  />
                </div>

                {giftError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#FDF0F3] border border-[#E5B8C6] px-4 py-3 text-sm text-[#8E2A48]"
                  >
                    {giftError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={giftSubmitting}
                  className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#9D4463] text-white text-sm font-semibold hover:bg-[#853652] disabled:opacity-60 transition-colors shadow-sm"
                >
                  {giftSubmitting ? t.portal.submitting : t.portal.giftSubmitButton}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Sevinch Opa's Private Dashboard (Strictly owner only) */}
        {isOwner && (
          <div
            data-testid="owner-private-dashboard"
            className="rounded-2xl bg-white border border-[#E5CFD5] p-6 sm:p-10 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 mb-8 border-b border-[#EAD9DE]">
              <div>
                <p className="text-xs font-semibold tracking-widest text-[#9D4463]">
                  {t.dashboard.kicker}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#3A2229] mt-1">
                  {t.dashboard.title}
                </h2>
                <p className="text-sm text-[#6B4A54] mt-1">{t.dashboard.subtitle}</p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => void fetchOwnerData(session.token)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#DEC9D0] text-xs font-medium text-[#3A2229] hover:bg-[#FDF9F8] transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.dashboard.refreshButton}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#9D4463] text-xs font-medium text-white hover:bg-[#853652] transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.nav.signOut}</span>
                </button>
              </div>
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="rounded-xl bg-[#FDF9F8] border border-[#EAD9DE] p-5">
                <p className="text-xs text-[#7E5B65]">{t.dashboard.totalWishesLabel}</p>
                <p
                  data-testid="total-wishes-count"
                  className="font-display text-4xl font-semibold text-[#3A2229] tabular-nums mt-1"
                >
                  {serverWishes.length}
                </p>
              </div>
              <div className="rounded-xl bg-[#FDF9F8] border border-[#EAD9DE] p-5">
                <p className="text-xs text-[#7E5B65]">{t.dashboard.totalGiftsLabel}</p>
                <p
                  data-testid="total-gifts-count"
                  className="font-display text-4xl font-semibold text-[#9D4463] tabular-nums mt-1"
                >
                  {serverGifts.length}
                </p>
              </div>
              <div className="rounded-xl bg-[#FDF9F8] border border-[#EAD9DE] p-5">
                <p className="text-xs text-[#7E5B65]">{t.dashboard.friendsLabel}</p>
                <p className="font-display text-4xl font-semibold text-[#3A2229] tabular-nums mt-1">
                  {friendsCount}
                </p>
              </div>
              <div className="rounded-xl bg-[#FDF9F8] border border-[#EAD9DE] p-5">
                <p className="text-xs text-[#7E5B65]">{t.dashboard.relativesLabel}</p>
                <p className="font-display text-4xl font-semibold text-[#B8925A] tabular-nums mt-1">
                  {relativesCount}
                </p>
              </div>
            </div>

            {/* Wishes vs Gifts Primary View Switch */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="tablist"
                  aria-label="Dashboard view"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF2F4] border border-[#EAD9DE]"
                >
                  <button
                    type="button"
                    role="tab"
                    data-testid="dashboard-tab-wishes"
                    aria-selected={dashboardTab === 'wishes'}
                    onClick={() => setDashboardTab('wishes')}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      dashboardTab === 'wishes'
                        ? 'bg-[#9D4463] text-white shadow-sm'
                        : 'text-[#6B4A54] hover:text-[#3A2229]'
                    }`}
                  >
                    {t.dashboard.viewWishes} ({serverWishes.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    data-testid="dashboard-tab-gifts"
                    aria-selected={dashboardTab === 'gifts'}
                    onClick={() => setDashboardTab('gifts')}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      dashboardTab === 'gifts'
                        ? 'bg-[#9D4463] text-white shadow-sm'
                        : 'text-[#6B4A54] hover:text-[#3A2229]'
                    }`}
                  >
                    {t.dashboard.viewGifts} ({serverGifts.length})
                  </button>
                </div>

                {/* Category Filter */}
                <div
                  role="tablist"
                  aria-label="Filter by sender group"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF2F4] border border-[#EAD9DE]"
                >
                  {(
                    [
                      { key: 'all', label: t.dashboard.filterAll },
                      { key: 'Dugona', label: t.dashboard.filterFriends },
                      { key: 'Qarindosh', label: t.dashboard.filterRelatives },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={filterCategory === tab.key}
                      onClick={() => setFilterCategory(tab.key)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        filterCategory === tab.key
                          ? 'bg-white text-[#3A2229] shadow-sm font-semibold'
                          : 'text-[#6B4A54] hover:text-[#3A2229]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full lg:w-72">
                <Search
                  className={`w-4 h-4 text-[#8E6D77] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                    isRtl ? 'right-3.5' : 'left-3.5'
                  }`}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label={t.dashboard.searchPlaceholder}
                  placeholder={t.dashboard.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full py-2 rounded-xl border border-[#DEC9D0] bg-[#FDF9F8] text-sm text-[#3A2229] focus:outline-none focus:ring-2 focus:ring-[#9D4463] focus:border-transparent ${
                    isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'
                  }`}
                />
              </div>
            </div>

            {dashboardError && (
              <div
                role="alert"
                className="mb-6 rounded-xl bg-[#FDF0F3] border border-[#E5B8C6] px-4 py-3 text-sm text-[#8E2A48]"
              >
                {dashboardError}
              </div>
            )}

            {/* Wishes List */}
            {dashboardTab === 'wishes' &&
              (dashboardLoading && serverWishes.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#7E5B65]">...</div>
              ) : filteredWishes.length === 0 ? (
                <div className="rounded-xl bg-[#FDF9F8] border border-[#EAD9DE] p-10 text-center">
                  <p className="font-display text-2xl font-semibold text-[#3A2229] mb-2">
                    {t.dashboard.emptyTitle}
                  </p>
                  <p className="text-sm text-[#6B4A54]">{t.dashboard.emptySubtitle}</p>
                </div>
              ) : (
                <div data-testid="wishes-list" className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredWishes.map((wish) => (
                    <article
                      key={wish.id}
                      className="rounded-xl bg-[#FDF9F8] border border-[#EAD9DE] p-6 flex flex-col justify-between"
                    >
                      <div>
                        <p className="text-[11px] font-medium text-[#7E5B65] mb-1">
                          {t.dashboard.fromPrefix}:
                        </p>
                        <h3
                          dir="auto"
                          className="font-display text-2xl font-semibold text-[#3A2229]"
                        >
                          {wish.senderName}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#7E5B65] mt-1 mb-4">
                          <span className="font-semibold text-[#9D4463]">
                            {wish.category === 'Qarindosh' ? t.gate.roleRelative : t.gate.roleFriend}
                          </span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={wish.createdAt} className="tabular-nums">
                            {formatWishTimestamp(wish.createdAt, lang)}
                          </time>
                        </div>
                        <p
                          dir="auto"
                          className="text-sm sm:text-base text-[#4B3139] leading-relaxed whitespace-pre-line"
                        >
                          {wish.message}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ))}

            {/* Gifts List */}
            {dashboardTab === 'gifts' &&
              (dashboardLoading && serverGifts.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#7E5B65]">...</div>
              ) : filteredGifts.length === 0 ? (
                <div className="rounded-xl bg-[#FDF9F8] border border-[#EAD9DE] p-10 text-center">
                  <p className="font-display text-2xl font-semibold text-[#3A2229] mb-2">
                    {t.dashboard.emptyTitle}
                  </p>
                  <p className="text-sm text-[#6B4A54]">{t.dashboard.emptySubtitle}</p>
                </div>
              ) : (
                <div data-testid="gifts-list" className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredGifts.map((gift) => {
                    const Icon = GIFT_ICON_MAP[gift.giftKey];
                    return (
                      <article
                        key={gift.id}
                        className="rounded-xl bg-[#FDF9F8] border border-[#E5D3C2] p-6"
                      >
                        <div className="flex items-start gap-3 mb-3">
                          <div className="w-10 h-10 rounded-xl bg-[#FBEFF3] border border-[#EAD4DC] flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5 text-[#9D4463]" aria-hidden="true" />
                          </div>
                          <div>
                            <h3 className="font-display text-xl font-semibold text-[#3A2229]">
                              {t.gifts[gift.giftKey].title}
                            </h3>
                            <p className="text-xs text-[#6B4A54] mt-0.5">
                              {t.dashboard.fromPrefix}:{' '}
                              <span dir="auto" className="font-semibold text-[#3A2229]">
                                {gift.senderName}
                              </span>{' '}
                              ·{' '}
                              <span className="font-semibold text-[#9D4463]">
                                {gift.category === 'Qarindosh' ? t.gate.roleRelative : t.gate.roleFriend}
                              </span>
                            </p>
                          </div>
                        </div>
                        <p
                          dir="auto"
                          className="text-sm text-[#4B3139] leading-relaxed mb-3 whitespace-pre-line"
                        >
                          {gift.note}
                        </p>
                        <time
                          dateTime={gift.createdAt}
                          className="text-xs text-[#7E5B65] tabular-nums"
                        >
                          {formatWishTimestamp(gift.createdAt, lang)}
                        </time>
                      </article>
                    );
                  })}
                </div>
              ))}

          </div>
        )}
      </div>
    </section>
  );
};
