import React, { createContext, useContext, useState, ReactNode } from 'react';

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

  const presentModal = (content: ReactNode, type: string = 'default') => {
    setModalContent(content);
    setModalType(type);
    setIsModalVisible(true);
  };

  const dismissModal = () => {
    setIsModalVisible(false);
    setModalContent(null);
    setModalType(null);
  };

  const value = {
    isModalVisible,
    modalContent,
    modalType,
    presentModal,
    dismissModal,
  };

  return (
    <ModalNavigationContext.Provider value={value}>
      {children}
    </ModalNavigationContext.Provider>
  );
};
