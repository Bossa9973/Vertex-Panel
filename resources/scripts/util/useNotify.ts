import { NotificationProps, showNotification } from '@mantine/notifications'

const useNotify = () => {
    return (props: Omit<NotificationProps, 'style'>) => {
        const isError = props.color === 'red'
        const isSuccess = props.color === 'green' || props.color === 'emerald'
        const leftAccent = isError ? '#EF4444' : isSuccess ? '#10B981' : 'rgba(255, 255, 255, 0.10)'

        return showNotification({
            ...props,
            style: {
                transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
                background: 'rgba(10, 12, 20, 0.85)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.10)',
                borderLeft: `3px solid ${leftAccent}`,
                borderRadius: '12px',
                boxShadow: '0 8px 24px -8px rgba(0, 0, 0, 0.6)',
                fontSize: '13px',
            },
        })
    }
}

export default useNotify