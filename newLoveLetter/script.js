/**
         * Interactive Romantic Love Letter Application
         * Handles state management, URL hash encoding/decoding for shareable links,
         * 3D envelope animations, ambient floating hearts canvas, and gentle Tone.js chimes.
         */
        (function () {
            'use strict';

            // Default Love Letter Content
            const DEFAULT_LETTER = {
                recipient: 'My Love',
                date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
                message: `From the very first moment our paths crossed, the ordinary days began to feel quietly extraordinary. In your laughter I have found my favorite melody, and in your presence I have discovered a home I never knew I was searching for.\n\nEvery shared glance, every quiet conversation, and every fleeting second with you becomes a memory I want to keep pressed safely between the pages of my life.\n\nNo matter where the seasons carry us, please know that my heart beats steadier, brighter, and infinitely fuller because of you.`,
                closing: 'Forever and always yours,',
                signature: 'Yours Truly',
                ps: 'Every love story is beautiful, but ours will always be my favorite.'
            };

            // Presets for quick inspiration in Edit Mode
            const PRESETS = {
                classic: {
                    message: DEFAULT_LETTER.message,
                    closing: 'Forever and always yours,',
                    ps: 'Every love story is beautiful, but ours will always be my favorite.'
                },
                anniversary: {
                    message: `Another year has turned its pages, and yet loving you still feels as fresh and wondrous as the very beginning. Looking back on all the moments we have woven together fills me with a gratitude deeper than words can hold.\n\nThank you for your patience, your warmth, and the gentle grace with which you walk beside me through every sunrise and storm.\n\nHere is to all our yesterdays, this precious today, and every tomorrow waiting ahead of us.`,
                    closing: 'With all my heart, today and always,',
                    ps: 'I would choose you again in every lifetime.'
                },
                missyou: {
                    message: `Even when miles or busy hours stand between us, you are never far from my thoughts. I catch myself smiling at small reminders of you throughout the day—a song on the radio, the warmth of afternoon light, or the quiet before sleep.\n\nUntil I can hold your hand again, let these words serve as a small embrace across the distance.\n\nCount the moments with me until we are together once more.`,
                    closing: 'Counting the hours until I see you,',
                    ps: 'Look up at the moon tonight—I will be looking too.'
                }
            };

            // Application State
            let letterData = { ...DEFAULT_LETTER };
            let isEnvelopeOpen = false;
            let isSoundEnabled = true;
            let synth = null;

            // DOM Elements
            const els = {
                envelopeStage: document.getElementById('envelope-stage'),
                envelopeWrapper: document.getElementById('envelope-wrapper'),
                envelopePrompt: document.getElementById('envelope-prompt'),
                envelopeRecipientBadge: document.getElementById('envelope-recipient-badge'),
                peekRecipient: document.getElementById('peek-recipient'),
                waxSealBtn: document.getElementById('wax-seal-btn'),
                letterStage: document.getElementById('letter-stage'),
                letterDateDisplay: document.getElementById('letter-date-display'),
                letterRecipientDisplay: document.getElementById('letter-recipient-display'),
                letterBodyDisplay: document.getElementById('letter-body-display'),
                letterClosingDisplay: document.getElementById('letter-closing-display'),
                letterSignatureDisplay: document.getElementById('letter-signature-display'),
                letterPsContainer: document.getElementById('letter-ps-container'),
                letterPsDisplay: document.getElementById('letter-ps-display'),
                resealBtn: document.getElementById('reseal-btn'),
                openEditBtn: document.getElementById('open-edit-btn'),
                letterEditBtn: document.getElementById('letter-edit-btn'),
                shareBtn: document.getElementById('share-btn'),
                printBtn: document.getElementById('print-btn'),
                soundToggleBtn: document.getElementById('sound-toggle-btn'),
                soundOnIcon: document.getElementById('sound-on-icon'),
                soundOffIcon: document.getElementById('sound-off-icon'),
                soundLabel: document.getElementById('sound-label'),
                editModal: document.getElementById('edit-modal'),
                closeModalBtn: document.getElementById('close-modal-btn'),
                letterForm: document.getElementById('letter-form'),
                inputRecipient: document.getElementById('input-recipient'),
                inputDate: document.getElementById('input-date'),
                inputMessage: document.getElementById('input-message'),
                inputClosing: document.getElementById('input-closing'),
                inputSignature: document.getElementById('input-signature'),
                inputPs: document.getElementById('input-ps'),
                saveAndSealBtn: document.getElementById('save-and-seal-btn'),
                resetDefaultBtn: document.getElementById('reset-default-btn'),
                toastBox: document.getElementById('toast-box'),
                toastMessage: document.getElementById('toast-message'),
                heartsCanvas: document.getElementById('hearts-canvas')
            };

            /**
             * Encode/Decode Unicode strings safely for URL Hash sharing
             */
            function encodePayload(obj) {
                try {
                    const json = JSON.stringify(obj);
                    const bytes = new TextEncoder().encode(json);
                    let binString = '';
                    bytes.forEach((b) => { binString += String.fromCharCode(b); });
                    return btoa(binString);
                } catch (e) {
                    return '';
                }
            }

            function decodePayload(encoded) {
                try {
                    const binString = atob(encoded);
                    const bytes = new Uint8Array(binString.length);
                    for (let i = 0; i < binString.length; i++) {
                        bytes[i] = binString.charCodeAt(i);
                    }
                    const json = new TextDecoder().decode(bytes);
                    return JSON.parse(json);
                } catch (e) {
                    return null;
                }
            }

            /**
             * Load initial letter from URL hash or localStorage
             */
            function loadInitialData() {
                const hash = window.location.hash;
                if (hash && hash.startsWith('#letter=')) {
                    const encoded = hash.slice(8);
                    const decoded = decodePayload(encoded);
                    if (decoded && decoded.message) {
                        letterData = {
                            recipient: decoded.recipient || DEFAULT_LETTER.recipient,
                            date: decoded.date || DEFAULT_LETTER.date,
                            message: decoded.message,
                            closing: decoded.closing || DEFAULT_LETTER.closing,
                            signature: decoded.signature || DEFAULT_LETTER.signature,
                            ps: decoded.ps || ''
                        };
                        return;
                    }
                }

                // Fallback to localStorage if user previously edited on this device
                try {
                    const saved = localStorage.getItem('keepsake_love_letter_v1');
                    if (saved) {
                        const parsed = JSON.parse(saved);
                        if (parsed && parsed.message) {
                            letterData = { ...DEFAULT_LETTER, ...parsed };
                        }
                    }
                } catch (err) {
                    // Ignore storage restrictions
                }
            }

            /**
             * Persist letter data to URL hash and localStorage
             */
            function syncDataToStorageAndUrl() {
                try {
                    localStorage.setItem('keepsake_love_letter_v1', JSON.stringify(letterData));
                } catch (err) {
                    // Ignore storage errors
                }

                const encoded = encodePayload(letterData);
                if (encoded) {
                    try {
                        window.history.replaceState(null, '', '#letter=' + encoded);
                    } catch (err) {
                        window.location.hash = 'letter=' + encoded;
                    }
                }
            }

            /**
             * Render letterData into both the Envelope preview and Parchment Letter view
             */
            function renderLetter() {
                els.envelopeRecipientBadge.textContent = letterData.recipient;
                els.peekRecipient.textContent = letterData.recipient;
                els.letterRecipientDisplay.textContent = letterData.recipient;
                els.letterDateDisplay.textContent = letterData.date;
                els.letterBodyDisplay.textContent = letterData.message;
                els.letterClosingDisplay.textContent = letterData.closing;
                els.letterSignatureDisplay.textContent = letterData.signature;

                if (letterData.ps && letterData.ps.trim().length > 0) {
                    els.letterPsDisplay.textContent = letterData.ps.trim();
                    els.letterPsContainer.classList.remove('hidden');
                } else {
                    els.letterPsContainer.classList.add('hidden');
                }
            }

            /**
             * Gentle procedural audio chimes using Tone.js
             */
            async function playChime(type) {
                if (!isSoundEnabled || typeof Tone === 'undefined') return;
                try {
                    if (Tone.context.state !== 'running') {
                        await Tone.start();
                    }
                    if (!synth) {
                        synth = new Tone.PolySynth(Tone.Synth, {
                            oscillator: { type: 'sine' },
                            envelope: { attack: 0.04, decay: 0.4, sustain: 0.15, release: 1.4 }
                        }).toDestination();
                        synth.volume.value = -14;
                    }

                    const now = Tone.now();
                    if (type === 'open') {
                        // Warm ascending harp-like chord (Fmaj9)
                        synth.triggerAttackRelease('F4', '1.2', now);
                        synth.triggerAttackRelease('A4', '1.2', now + 0.08);
                        synth.triggerAttackRelease('C5', '1.2', now + 0.16);
                        synth.triggerAttackRelease('E5', '1.5', now + 0.24);
                        synth.triggerAttackRelease('G5', '1.8', now + 0.32);
                    } else if (type === 'seal') {
                        // Soft descending closure
                        synth.triggerAttackRelease('C5', '0.8', now);
                        synth.triggerAttackRelease('A4', '0.8', now + 0.09);
                        synth.triggerAttackRelease('F4', '1.1', now + 0.18);
                    }
                } catch (e) {
                    // Fail silently if audio blocked
                }
            }

            /**
             * Open the Envelope & Reveal the Parchment Letter
             */
            function openEnvelope() {
                if (isEnvelopeOpen) return;
                isEnvelopeOpen = true;

                playChime('open');
                spawnBurstHearts(26);

                // Step 1: Break wax seal & flip top flap open, slide letter peek up
                els.envelopeWrapper.classList.add('is-open');
                els.envelopePrompt.style.opacity = '0';

                // Step 2: Transition envelope out and unfold parchment letter smoothly
                setTimeout(() => {
                    els.envelopeWrapper.classList.add('is-dismissed');
                }, 650);

                setTimeout(() => {
                    els.envelopeStage.classList.add('hidden');
                    els.letterStage.classList.remove('letter-hidden');
                    // Trigger reflow before adding visible class for smooth CSS transition
                    void els.letterStage.offsetWidth;
                    els.letterStage.classList.add('letter-visible');
                }, 980);
            }

            /**
             * Fold Letter & Re-seal Envelope
             */
            function closeAndResealEnvelope() {
                if (!isEnvelopeOpen) return;
                isEnvelopeOpen = false;

                playChime('seal');

                els.letterStage.classList.remove('letter-visible');
                els.letterStage.classList.add('letter-hidden');

                setTimeout(() => {
                    els.envelopeStage.classList.remove('hidden');
                    void els.envelopeWrapper.offsetWidth;
                    els.envelopeWrapper.classList.remove('is-dismissed');

                    setTimeout(() => {
                        els.envelopeWrapper.classList.remove('is-open');
                        els.envelopePrompt.style.opacity = '1';
                    }, 120);
                }, 380);
            }

            /**
             * Toast Notification Helper (Replaces alert())
             */
            let toastTimer = null;
            function showToast(msg) {
                els.toastMessage.textContent = msg;
                els.toastBox.classList.remove('opacity-0', 'translate-y-4');
                els.toastBox.classList.add('opacity-100', 'translate-y-0');

                if (toastTimer) clearTimeout(toastTimer);
                toastTimer = setTimeout(() => {
                    els.toastBox.classList.remove('opacity-100', 'translate-y-0');
                    els.toastBox.classList.add('opacity-0', 'translate-y-4');
                }, 3000);
            }

            /**
             * Copy Shareable URL using document.execCommand('copy') for iframe compatibility
             */
            function copyShareableLink() {
                syncDataToStorageAndUrl();
                const shareUrl = window.location.href;

                const tempInput = document.createElement('textarea');
                tempInput.value = shareUrl;
                tempInput.setAttribute('readonly', '');
                tempInput.style.position = 'fixed';
                tempInput.style.left = '-9999px';
                document.body.appendChild(tempInput);
                tempInput.select();
                tempInput.setSelectionRange(0, 99999);

                let success = false;
                try {
                    success = document.execCommand('copy');
                } catch (err) {
                    success = false;
                }
                document.body.removeChild(tempInput);

                if (success) {
                    showToast('Sealed letter link copied! Ready to send.');
                } else {
                    showToast('Link updated in address bar — copy URL to share!');
                }
            }

            /**
             * Edit Modal Controls
             */
            function openEditModal() {
                els.inputRecipient.value = letterData.recipient;
                els.inputDate.value = letterData.date;
                els.inputMessage.value = letterData.message;
                els.inputClosing.value = letterData.closing;
                els.inputSignature.value = letterData.signature;
                els.inputPs.value = letterData.ps || '';

                els.editModal.classList.remove('hidden');
                els.editModal.classList.add('flex');
            }

            function closeEditModal() {
                els.editModal.classList.add('hidden');
                els.editModal.classList.remove('flex');
            }

            function applyFormChanges(sealAfterSave) {
                letterData = {
                    recipient: els.inputRecipient.value.trim() || DEFAULT_LETTER.recipient,
                    date: els.inputDate.value.trim() || DEFAULT_LETTER.date,
                    message: els.inputMessage.value.trim() || DEFAULT_LETTER.message,
                    closing: els.inputClosing.value.trim() || DEFAULT_LETTER.closing,
                    signature: els.inputSignature.value.trim() || DEFAULT_LETTER.signature,
                    ps: els.inputPs.value.trim()
                };

                renderLetter();
                syncDataToStorageAndUrl();
                closeEditModal();

                if (sealAfterSave) {
                    if (isEnvelopeOpen) {
                        closeAndResealEnvelope();
                    }
                    showToast('Letter saved and sealed in the envelope!');
                } else {
                    if (!isEnvelopeOpen) {
                        openEnvelope();
                    }
                    showToast('Your personalized letter has been updated.');
                }
            }

            /**
             * Ambient Floating Hearts Particle Canvas
             */
            const ctx = els.heartsCanvas.getContext('2d');
            let particles = [];
            let canvasWidth = 0;
            let canvasHeight = 0;

            function resizeCanvas() {
                canvasWidth = els.heartsCanvas.width = window.innerWidth;
                canvasHeight = els.heartsCanvas.height = window.innerHeight;
            }

            function createHeartParticle(isBurst = false) {
                const colors = [
                    'rgba(225, 29, 72, 0.22)',
                    'rgba(190, 18, 60, 0.18)',
                    'rgba(244, 63, 94, 0.25)',
                    'rgba(217, 119, 6, 0.16)',
                    'rgba(251, 113, 133, 0.28)'
                ];
                return {
                    x: isBurst ? canvasWidth / 2 + (Math.random() - 0.5) * 140 : Math.random() * canvasWidth,
                    y: isBurst ? canvasHeight / 2 + (Math.random() - 0.5) * 80 : canvasHeight + 20 + Math.random() * 100,
                    size: isBurst ? 8 + Math.random() * 11 : 6 + Math.random() * 12,
                    speedY: isBurst ? -(1.5 + Math.random() * 2.8) : -(0.35 + Math.random() * 0.75),
                    speedX: isBurst ? (Math.random() - 0.5) * 3.5 : (Math.random() - 0.5) * 0.4,
                    wobblePhase: Math.random() * Math.PI * 2,
                    wobbleSpeed: 0.015 + Math.random() * 0.02,
                    rotation: (Math.random() - 0.5) * 0.5,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    alpha: isBurst ? 0.95 : 0.75,
                    decay: isBurst ? 0.008 : 0
                };
            }

            function spawnBurstHearts(count) {
                for (let i = 0; i < count; i++) {
                    particles.push(createHeartParticle(true));
                }
            }

            function drawHeartShape(x, y, size, rotation, color, alpha) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(rotation);
                ctx.globalAlpha = Math.max(0, alpha);
                ctx.fillStyle = color;

                ctx.beginPath();
                const topCurveHeight = size * 0.3;
                ctx.moveTo(0, topCurveHeight);
                ctx.bezierCurveTo(0, 0, -size / 2, 0, -size / 2, topCurveHeight);
                ctx.bezierCurveTo(-size / 2, (size + topCurveHeight) / 2, 0, (size + topCurveHeight) / 1.35, 0, size);
                ctx.bezierCurveTo(0, (size + topCurveHeight) / 1.35, size / 2, (size + topCurveHeight) / 2, size / 2, topCurveHeight);
                ctx.bezierCurveTo(size / 2, 0, 0, 0, 0, topCurveHeight);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            function initParticles() {
                resizeCanvas();
                particles = [];
                const initialCount = Math.min(28, Math.floor(canvasWidth / 35));
                for (let i = 0; i < initialCount; i++) {
                    const p = createHeartParticle(false);
                    p.y = Math.random() * canvasHeight;
                    particles.push(p);
                }
            }

            function animateHearts() {
                ctx.clearRect(0, 0, canvasWidth, canvasHeight);

                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.wobblePhase += p.wobbleSpeed;
                    p.y += p.speedY;
                    p.x += p.speedX + Math.sin(p.wobblePhase) * 0.35;
                    p.rotation = Math.sin(p.wobblePhase) * 0.22;

                    if (p.decay > 0) {
                        p.alpha -= p.decay;
                    }

                    drawHeartShape(p.x, p.y, p.size, p.rotation, p.color, p.alpha);

                    if (p.y < -30 || p.alpha <= 0) {
                        if (p.decay > 0) {
                            particles.splice(i, 1);
                        } else {
                            particles[i] = createHeartParticle(false);
                        }
                    }
                }

                requestAnimationFrame(animateHearts);
            }

            /**
             * Event Listeners Binding
             */
            function bindEvents() {
                // Wax seal click / tap
                els.waxSealBtn.addEventListener('click', openEnvelope);

                // Allow tapping the envelope itself when closed
                els.envelopeWrapper.addEventListener('click', (e) => {
                    if (!isEnvelopeOpen && e.target !== els.waxSealBtn) {
                        openEnvelope();
                    }
                });

                // Re-seal button
                els.resealBtn.addEventListener('click', closeAndResealEnvelope);

                // Edit modal triggers
                els.openEditBtn.addEventListener('click', openEditModal);
                els.letterEditBtn.addEventListener('click', openEditModal);
                els.closeModalBtn.addEventListener('click', closeEditModal);

                // Close modal when clicking backdrop
                els.editModal.addEventListener('click', (e) => {
                    if (e.target === els.editModal) closeEditModal();
                });

                // Form Submit (Save & Read)
                els.letterForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    applyFormChanges(false);
                });

                // Save & Seal Envelope
                els.saveAndSealBtn.addEventListener('click', () => {
                    applyFormChanges(true);
                });

                // Preset buttons inside modal
                document.querySelectorAll('.preset-btn').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const key = btn.getAttribute('data-preset');
                        const preset = PRESETS[key];
                        if (preset) {
                            els.inputMessage.value = preset.message;
                            els.inputClosing.value = preset.closing;
                            els.inputPs.value = preset.ps;
                        }
                    });
                });

                // Reset to Default
                els.resetDefaultBtn.addEventListener('click', () => {
                    els.inputRecipient.value = DEFAULT_LETTER.recipient;
                    els.inputDate.value = DEFAULT_LETTER.date;
                    els.inputMessage.value = DEFAULT_LETTER.message;
                    els.inputClosing.value = DEFAULT_LETTER.closing;
                    els.inputSignature.value = DEFAULT_LETTER.signature;
                    els.inputPs.value = DEFAULT_LETTER.ps;
                    showToast('Restored default romantic template.');
                });

                // Copy Shareable Link
                els.shareBtn.addEventListener('click', copyShareableLink);

                // Print Letter
                els.printBtn.addEventListener('click', () => {
                    window.print();
                });

                // Sound Toggle
                els.soundToggleBtn.addEventListener('click', () => {
                    isSoundEnabled = !isSoundEnabled;
                    els.soundOnIcon.classList.toggle('hidden', !isSoundEnabled);
                    els.soundOffIcon.classList.toggle('hidden', isSoundEnabled);
                    els.soundLabel.textContent = isSoundEnabled ? 'Sound On' : 'Muted';
                    showToast(isSoundEnabled ? 'Gentle chimes enabled' : 'Sound muted');
                });

                // Escape key closes modal
                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && !els.editModal.classList.contains('hidden')) {
                        closeEditModal();
                    }
                });

                // Responsive canvas resize
                window.addEventListener('resize', resizeCanvas);
            }

            // Initialize Application on Window Load
            window.onload = function () {
                loadInitialData();
                renderLetter();
                bindEvents();
                initParticles();
                animateHearts();
            };
        })();