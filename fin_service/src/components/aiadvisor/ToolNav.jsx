import { TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Advisor tool picker: one row of tabs under the page title, so each tool
 * gets the full width below it. Short names on phones, where it scrolls sideways.
 */
export function ToolNav({ tools }) {
  return (
    <TabsList aria-label="Advisor tools" className="-mx-4 gap-6 px-4 sm:mx-0 sm:px-0">
      {tools.map(({ id, name, short, icon: Icon }) => (
        <TabsTrigger key={id} value={id}>
          <Icon className="hidden sm:block" aria-hidden="true" />
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{name}</span>
        </TabsTrigger>
      ))}
    </TabsList>
  );
}
