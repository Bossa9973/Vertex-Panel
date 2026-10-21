import { ApplicationStore } from '@/state'
import { FlashMessage, FlashStore } from '@/state/flashes'
import { Actions, useStoreActions } from 'easy-peasy'

interface KeyedFlashStore {
    addFlash: (message: FlashMessage) => void
    addError: (message: string, title?: string) => void
    clearFlashes: () => void
    clearAndAddHttpError: (error?: Error | string | null) => void
}

const useFlash = (): Actions<FlashStore> => {
    return useStoreActions(
        (actions: Actions<ApplicationStore>) => actions.flashes
    )
}

const useFlashKey = (key: string): KeyedFlashStore => {
    const { addFlash, clearFlashes, clearAndAddHttpError } = useFlash()

    return {
        addFlash: message => addFlash({ key, ...message }),
        addError: (message, title) =>
            addFlash({ key, message, title, type: 'error' }),
        clearFlashes: () => clearFlashes(key),
        clearAndAddHttpError: error => clearAndAddHttpError({ key, error }),
    }
}

export { useFlashKey }
export default useFlash