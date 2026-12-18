import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AvailabilitySocketListener } from '../../listeners/AvailabilitySocketListener/AvailabilitySocketListener'
import { Header } from '../../components/Header/Header'
import { Sidebar } from '../../components/Sidebar/Sidebar'
import { CreateWorkspaceModal } from '../../components/CreateWorkspaceModal/CreateWorkspaceModal'
import { CreateBoardModal } from '../../components/CreateBoardModal/CreateBoardModal'
import { useUser, useUpdateUserProfile } from '../../hooks/useUser'
import { useToast } from '../../hooks/useToast'
import { getErrorMessage } from '../../utils/error'
import './AppLayout.css'

export const AppLayout = () => {
    const { data: user } = useUser()
    const { updateUserProfile } = useUpdateUserProfile()

    const { error } = useToast()

    const [sidebarHidden, setSidebarHidden] = useState(false)
    const [isUpdatingSidebar, setIsUpdatingSidebar] = useState(false)

    const [showCreateWorkspaceModal, setShowCreateWorkspaceModal] = useState(false)
    const [showCreateBoardModal, setShowCreateBoardModal] = useState(false)

    useEffect(() => {
        if (!user) return

        setSidebarHidden(user.preferences?.sidebar_hidden === true)
    }, [user?.id, user?.preferences?.sidebar_hidden])

    const handleToggleSidebar = async () => {
        if (isUpdatingSidebar) return

        const nextValue = !sidebarHidden

        setSidebarHidden(nextValue)
        setIsUpdatingSidebar(true)

        try {
            await updateUserProfile({
                preferences: {
                    sidebar_hidden: nextValue
                }
            })
        } catch (err) {
            setSidebarHidden(!nextValue)

            error({
                title: 'Erro ao atualizar preferência',
                message: getErrorMessage(err)
            })
        } finally {
            setIsUpdatingSidebar(false)
        }
    }

    const openCreateWorkspaceModal = () => {
        setShowCreateWorkspaceModal(true)
    }

    const closeCreateWorkspaceModal = () => {
        setShowCreateWorkspaceModal(false)
    }

    const openCreateBoardModal = () => {
        setShowCreateBoardModal(true)
    }

    const closeCreateBoardModal = () => {
        setShowCreateBoardModal(false)
    }

    return (
        <div className="app-layout">
            <AvailabilitySocketListener />

            <Header
                sidebarHidden={sidebarHidden}
                onToggleSidebar={handleToggleSidebar}
                isTogglingSidebar={isUpdatingSidebar}
            />
            <div className={`app-layout-body ${sidebarHidden ? 'sidebar-hidden' : ''}`}>
                <Sidebar onCreateWorkspace={openCreateWorkspaceModal} onCreateBoard={openCreateBoardModal} />
                <main className="app-layout-main">
                    <Outlet context={{ openCreateWorkspaceModal, openCreateBoardModal }} />
                </main>
            </div>
            <CreateWorkspaceModal
                open={showCreateWorkspaceModal}
                onClose={closeCreateWorkspaceModal}
            />
            <CreateBoardModal
                open={showCreateBoardModal}
                onClose={closeCreateBoardModal}
            />
        </div>
    )
}