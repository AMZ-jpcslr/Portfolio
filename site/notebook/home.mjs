import { renderWorks } from './projects.mjs';
import { renderGearRule } from './gears.mjs';
import { renderResearch } from './research.mjs';
import { renderContactPage } from './contact.mjs';

export const renderWorksPage = () => renderWorks();
export const renderResearchPage = () => renderResearch();
export const renderContact = () => renderContactPage(renderGearRule());
