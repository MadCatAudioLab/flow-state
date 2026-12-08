import { JSXElement } from "solid-js";

import { ViewApeKeyModal } from "./account-settings/ViewApeKeyModal";
import { AlertsModal } from "./alerts/AlertsModal";
import { CommandlineModal } from "./CommandlineModal";
import { ContactModal } from "./ContactModal";
import { CookiesModal } from "./CookiesModal";
import { BooksModal } from "./BooksModal";
import { EditResultTagsModal } from "./EditResultTagsModal";
import { ForgotPasswordModal } from "./ForgotPasswordModal";
import { LastSignedOutResultModal } from "./LastSignedOutResultModal";
import { PbTablesModal } from "./PbTablesModal";
import { AddPresetModal } from "./preset/AddPresetModal";
import { EditPresetModal } from "./preset/EditPresetModal";
import { RegisterCaptchaModal } from "./RegisterCaptchaModal";
import { SimpleModal } from "./SimpleModal";
import { StreakHourOffsetModal } from "./StreakHourOffsetModal";
import { SupportModal } from "./SupportModal";
import { TheRestModal } from "./TheRestModal";
import { ThirdPartySignUpModal } from "./ThirdPartySignUpModal";
import { UserReportModal } from "./UserReportModal";
import { VersionHistoryModal } from "./VersionHistoryModal";

export function Modals(): JSXElement {
  return (
    <>
      <CommandlineModal />
      <AlertsModal />
      <VersionHistoryModal />
      <ContactModal />
      <RegisterCaptchaModal />
      <SupportModal />
      <SimpleModal />
      <BooksModal />
      <PbTablesModal />
      <CookiesModal />
      <AddPresetModal />
      <EditPresetModal />
      <ViewApeKeyModal />
      <LastSignedOutResultModal />
      <StreakHourOffsetModal />
      <ThirdPartySignUpModal />
      <ForgotPasswordModal />
      <UserReportModal />
      <EditResultTagsModal />
      <TheRestModal />
    </>
  );
}
