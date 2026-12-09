import {
    CheckIcon,
    ClipboardDocumentIcon,
    EyeIcon,
    EyeSlashIcon,
    SparklesIcon,
} from '@heroicons/react/24/outline'
import { useState } from 'react'

import createPveAdminUser from '@/api/admin/nodes/createPveAdminUser'
import { useFlashKey } from '@/util/useFlash'

import MessageBox from '@/components/elements/MessageBox'

const generateStrongPassword = (length = 18): string => {
    const charset =
        'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+'
    const bytes = new Uint32Array(length)
    window.crypto.getRandomValues(bytes)
    let result = ''
    for (let i = 0; i < length; i++) {
        result += charset.charAt(bytes[i] % charset.length)
    }
    return result
}

export interface UseCreatePveAdminFormOptions {
    nodeId?: number
    nodeName?: string
    flashKey: string
    onSuccess?: () => void
}

export const useCreatePveAdminForm = ({
    nodeId,
    nodeName,
    flashKey,
    onSuccess,
}: UseCreatePveAdminFormOptions) => {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [email, setEmail] = useState('')
    const [comment, setComment] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [copied, setCopied] = useState(false)
    const [loading, setLoading] = useState(false)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)
    const [createdUserId, setCreatedUserId] = useState<string | null>(null)

    const { clearFlashes, clearAndAddHttpError } = useFlashKey(flashKey)

    const trimmedUsername = username.trim()
    const resolvedUserId = trimmedUsername
        ? trimmedUsername.includes('@')
            ? trimmedUsername
            : `${trimmedUsername}@pve`
        : 'admin@pve'

    const isValid = Boolean(trimmedUsername) && password.length >= 6

    const handleGenerate = () => {
        setPassword(generateStrongPassword(18))
        setShowPassword(true)
    }

    const handleCopy = () => {
        if (!password) return
        navigator.clipboard.writeText(password)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    const resetForm = () => {
        clearFlashes()
        setUsername('')
        setPassword('')
        setEmail('')
        setComment('')
        setShowPassword(false)
        setCopied(false)
        setSuccessMessage(null)
        setCreatedUserId(null)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!nodeId || !isValid) return

        clearFlashes()
        setSuccessMessage(null)
        setCreatedUserId(null)
        setLoading(true)

        try {
            const res = await createPveAdminUser(nodeId, {
                username: trimmedUsername,
                password,
                email: email.trim() || undefined,
                comment: comment.trim() || undefined,
            })

            setCreatedUserId(res.userid)
            setSuccessMessage(
                res.message ||
                    `Successfully created PVE Administrator user ${res.userid}${nodeName ? ` on ${nodeName}` : ''}.`
            )
            onSuccess?.()
        } catch (error) {
            clearAndAddHttpError(error as Error)
        } finally {
            setLoading(false)
        }
    }

    return {
        username,
        setUsername,
        password,
        setPassword,
        email,
        setEmail,
        comment,
        setComment,
        showPassword,
        setShowPassword,
        copied,
        loading,
        successMessage,
        createdUserId,
        resolvedUserId,
        isValid,
        handleGenerate,
        handleCopy,
        resetForm,
        handleSubmit,
    }
}

interface FieldsProps {
    state: ReturnType<typeof useCreatePveAdminForm>
}

export const PveAdminUserFormFields = ({ state }: FieldsProps) => {
    const {
        username,
        setUsername,
        password,
        setPassword,
        email,
        setEmail,
        comment,
        setComment,
        showPassword,
        setShowPassword,
        copied,
        successMessage,
        createdUserId,
        resolvedUserId,
        handleGenerate,
        handleCopy,
    } = state

    return (
        <div className='space-y-4 font-sans text-left'>
            {successMessage && (
                <MessageBox title='Success' type='info'>
                    <div>
                        <p>{successMessage}</p>
                        {createdUserId && (
                            <p className='mt-1 text-xs font-mono text-blue-200'>
                                User ID: {createdUserId} (Role: Administrator on /)
                            </p>
                        )}
                    </div>
                </MessageBox>
            )}

            <p className='text-xs text-gray-300 leading-relaxed'>
                Creates a new Proxmox VE user via{' '}
                <code className='text-emerald-300 font-mono bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-800'>
                    POST /api2/json/access/users
                </code>{' '}
                and grants full{' '}
                <code className='text-amber-300 font-mono bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-800'>
                    Administrator
                </code>{' '}
                permissions on{' '}
                <code className='text-blue-300 font-mono bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-800'>
                    /
                </code>
                .
            </p>

            <div>
                <label className='block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5'>
                    Username (or User ID)
                </label>
                <input
                    type='text'
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder='admin'
                    required
                    maxLength={64}
                    pattern='[A-Za-z0-9._-]+(@(pve|pam))?'
                    className='w-full text-xs font-mono bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500'
                />
                <span className='text-[11px] text-gray-500 mt-1 block'>
                    Will be created as{' '}
                    <span className='text-gray-300 font-mono'>
                        {resolvedUserId}
                    </span>
                    . Omitting the realm defaults to{' '}
                    <span className='text-gray-400 font-mono'>@pve</span> (recommended for Proxmox Web UI login).
                </span>
            </div>

            <div>
                <div className='flex items-center justify-between mb-1.5'>
                    <label className='block text-xs font-bold text-gray-300 uppercase tracking-wider'>
                        Password
                    </label>
                    <button
                        type='button'
                        onClick={handleGenerate}
                        className='text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer transition'
                    >
                        <SparklesIcon className='w-3.5 h-3.5' /> Generate Strong Password
                    </button>
                </div>
                <div className='relative flex items-center'>
                    <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder='Enter or generate password (min 6 chars)'
                        required
                        minLength={6}
                        maxLength={128}
                        className='w-full text-xs font-mono bg-neutral-900 border border-neutral-700 rounded-lg pl-3 pr-20 py-2.5 text-white focus:outline-none focus:border-blue-500'
                    />
                    <div className='absolute right-2 flex items-center gap-1.5'>
                        {password && (
                            <button
                                type='button'
                                onClick={handleCopy}
                                title='Copy Password'
                                className='p-1 text-gray-400 hover:text-white transition'
                            >
                                {copied ? (
                                    <CheckIcon className='w-4 h-4 text-emerald-400' />
                                ) : (
                                    <ClipboardDocumentIcon className='w-4 h-4' />
                                )}
                            </button>
                        )}
                        <button
                            type='button'
                            onClick={() => setShowPassword(!showPassword)}
                            title={showPassword ? 'Hide password' : 'Show password'}
                            className='p-1 text-gray-400 hover:text-white transition'
                        >
                            {showPassword ? (
                                <EyeSlashIcon className='w-4 h-4' />
                            ) : (
                                <EyeIcon className='w-4 h-4' />
                            )}
                        </button>
                    </div>
                </div>
                {copied && (
                    <span className='text-[11px] text-emerald-400 font-semibold mt-1 block'>
                        ✓ Copied password to clipboard!
                    </span>
                )}
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                <div>
                    <label className='block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5'>
                        Email <span className='text-gray-500 font-normal normal-case'>(optional)</span>
                    </label>
                    <input
                        type='email'
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder='admin@example.com'
                        maxLength={191}
                        className='w-full text-xs bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500'
                    />
                </div>
                <div>
                    <label className='block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5'>
                        Comment <span className='text-gray-500 font-normal normal-case'>(optional)</span>
                    </label>
                    <input
                        type='text'
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        placeholder='Created via Vertex Panel'
                        maxLength={255}
                        className='w-full text-xs bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500'
                    />
                </div>
            </div>

            <MessageBox title='Important' type='warning'>
                Save or copy the password before leaving this page. The new user will immediately receive full Administrator access on this Proxmox VE node.
            </MessageBox>
        </div>
    )
}
