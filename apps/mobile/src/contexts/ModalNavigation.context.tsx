import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useMemo,
  useCallback,
} from 'react';

interface ModalNavigationContextType {
  isModalVisible: boolean;
  modalContent: ReactNode | null;
  modalType: string | null;
  presentModal: (content: ReactNode, type?: string) => void;
  dismissModal: () => void;
}

const ModalNavigationContext = createContext<
  ModalNavigationContextType | undefined
>(undefined);

export const useModalNavigation = () => {
  const context = useContext(ModalNavigationContext);
  if (!context) {
    throw new Error(
      'useModalNavigation must be used within a ModalNavigationProvider'
    );
  }
  return context;
};

interface ModalNavigationProviderProps {
  children: ReactNode;
}

export const ModalNavigationProvider: React.FC<
  ModalNavigationProviderProps
> = ({ children }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalContent, setModalContent] = useState<ReactNode | null>(null);
  const [modalType, setModalType] = useState<string | null>(null);

  // PERFORMANCE OPTIMIZATION: Stable function references with useCallback
  const presentModal = useCallback((content: ReactNode, type = 'default') => {
    setModalContent(content);
    setModalType(type);
    setIsModalVisible(true);
  }, []);

  const dismissModal = useCallback(() => {
    setIsModalVisible(false);
    setModalContent(null);
    setModalType(null);
  }, []);

  // PERFORMANCE OPTIMIZATION: Separate state from actions to minimize re-renders
  const modalState = useMemo(
    () => ({
      isModalVisible,
      modalContent,
      modalType,
    }),
    [isModalVisible, modalContent, modalType]
  );

  const modalActions = useMemo(
    () => ({
      presentModal,
      dismissModal,
    }),
    [presentModal, dismissModal]
  );

  const value = useMemo(
    () => ({
      ...modalState,
      ...modalActions,
    }),
    [modalState, modalActions]
  );

  return (
    <ModalNavigationContext.Provider value={value}>
      {children}
    </ModalNavigationContext.Provider>
  );
};
