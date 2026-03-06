import { Search } from "lucide-react";

const SearchInput = () => {
  return (
    <div className="relative hidden w-full max-w-xl lg:block">
      <form
        action="/search"
        method="get"
        className="flex w-full items-center rounded-full bg-white px-5 py-3 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.75)]"
      >
        <Search className="mr-2 h-5 w-5 text-cinstit-brown opacity-70" />
        <input
          type="text"
          name="q"
          placeholder="Cauta produsul dorit"
          className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/45"
        />
      </form>
    </div>
  );
};

export default SearchInput;
