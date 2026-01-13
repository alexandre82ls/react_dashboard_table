import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  DataGrid,
  GridColDef,
  GridColumnVisibilityModel,
  GridToolbar,
} from "@mui/x-data-grid";
import $ from "jquery";
import { debounce } from "lodash";
import "./dataTable.scss";
import "/node_modules/flag-icons/css/flag-icons.min.css";
import CountryCodeWithFlag from "../countryCodeWithFlag/CountryCodeWithFlag";
import { dataUsers, flattenData } from "../../data.ts";

type Props = {
  rows: DataRow[];
};

type Filter = {
  id: number;
  field: string;
  operator: string;
  value: string;
  logic?: string;
};

type DataRow = {
  [key: string]: any;
  PlayerId: string;
};

// Constants for filter operators
const FILTER_OPERATORS = [
  { value: "contains", label: "contains" },
  { value: "equals", label: "equals" },
  { value: "startsWith", label: "starts with" },
  { value: "endsWith", label: "ends with" },
  { value: "isEmpty", label: "is empty" },
  { value: "isNotEmpty", label: "is not empty" },
  { value: "isAnyOf", label: "is any of" },
];

// Function to generate filter control elements
const generateFilterControls = (columnOptions: string) => `
  <select class="custom-columns-select">
    ${columnOptions}
  </select>
  <select class="custom-operator-select">
    ${FILTER_OPERATORS.map(
      (operator) =>
        `<option value="${operator.value}">${operator.label}</option>`
    ).join("")}
  </select>
  <input type="text" class="custom-value-input" placeholder="Filter value"/>
`;

// Function to create the initial filter form
const createInitialFilterForm = (
  columnOptions: string,
  filterIdCounter: React.MutableRefObject<number>
) => `
  <div class="custom-filter-form">
    <div class="custom-paper" data-filter-id="${filterIdCounter.current}">
      <div class="custom-panel-wrapper">
        <div class="custom-panel-content">
          <div class="custom-filter-form-content">
            <button class="custom-add-button">Add</button>
            <button class="custom-close-all-button">Close All</button>
            ${generateFilterControls(columnOptions)}
          </div>
        </div>
      </div>
    </div>
  </div>
`;

// Function to create additional filter form elements
const createAdditionalFilterForm = (
  columnOptions: string,
  filterId: number
) => `
  <div class="custom-paper" data-filter-id="${filterId}">
    <div class="custom-panel-wrapper">
      <div class="custom-panel-content">
        <div class="custom-filter-form-content">
          <button class="custom-close-filter-button">X</button>
          <label class="custom-radio-label">
            <input type="radio" name="logic-operator-${filterId}" value="and" checked> And
          </label>
          <label class="custom-radio-label">
            <input type="radio" name="logic-operator-${filterId}" value="or"> Or
          </label>
          ${generateFilterControls(columnOptions)}
        </div>
      </div>
    </div>
  </div>
`;

// Function to apply individual filter conditions
const applyFilter = (
  fieldValue: string,
  filterValue: string,
  operator: string
) => {
  switch (operator) {
    case "contains":
      return fieldValue.includes(filterValue);
    case "equals":
      return fieldValue === filterValue;
    case "startsWith":
      return fieldValue.startsWith(filterValue);
    case "endsWith":
      return fieldValue.endsWith(filterValue);
    case "isEmpty":
      return fieldValue === "";
    case "isNotEmpty":
      return fieldValue !== "";
    default:
      return true;
  }
};

// Function to filter rows
const filterRow = (
  row: DataRow,
  field: string,
  value: string,
  operator: string
) => {
  const fieldValue = row[field]?.toString().toLowerCase();
  const filterValue = value.toLowerCase();
  return applyFilter(fieldValue, filterValue, operator);
};

// Function to generate columns dynamically based on data keys
const generateColumns = (data: DataRow[]): GridColDef[] => {
  if (data.length === 0) return [];

  const columns: GridColDef[] = [];
  const keysSet = new Set<string>();

  // Function to add keys from nested objects
  const addKeys = (obj: any, prefix: string = "") => {
    Object.keys(obj).forEach((key) => {
      const fullPath = prefix ? `${prefix}.${key}` : key;
      keysSet.add(fullPath);
      if (
        typeof obj[key] === "object" &&
        obj[key] !== null &&
        !Array.isArray(obj[key])
      ) {
        addKeys(obj[key], fullPath);
      }
    });
  };

  data.forEach((row) => addKeys(row));

  // Function to add a column definition
  const addColumn = (
    field: string,
    headerName: string,
    flex: number,
    renderCell?: (params: any) => JSX.Element
  ) => {
    columns.push({ field, headerName, flex, renderCell });
  };

  keysSet.forEach((key) => {
    if (key === "Locations.LastLogin.CountryCode") {
      addColumn(key, "Country Code", 1, (params) => (
        <CountryCodeWithFlag code={params.row[key]} />
      ));
    } else {
      addColumn(key, key, 1, (params) => (
        <span>
          {params.row[key] !== undefined ? params.row[key].toString() : ""}
        </span>
      ));
    }
  });

  return columns;
};

const DataTable: React.FC<Props> = () => {
  const flattenedRows: DataRow[] = flattenData(dataUsers).map((row) => ({
    ...row,
    PlayerId: row.PlayerId || "",
  }));
  const [filteredRows, setFilteredRows] = useState<DataRow[]>(flattenedRows);
  const [paginationModel, setPaginationModel] = useState({
    pageSize: 25,
    page: 0,
  });
  const filterButtonRef = useRef<HTMLButtonElement | null>(null);
  const filtersRef = useRef<Filter[]>([]);
  const filterIdCounter = useRef(0);

  // Generate columns from data rows
  const columns: GridColDef[] = useMemo(() => generateColumns(flattenedRows), [flattenedRows]);

  // Apply filters to the data rows
  const applyFilters = useCallback(() => {
    let filtered = flattenedRows;
    const activeFilters = filtersRef.current.filter((filter) => filter.value);

    if (activeFilters.length === 0) {
      setFilteredRows(flattenedRows);
      return;
    }

    activeFilters.forEach((filter, index) => {
      const { field, operator, value, logic } = filter;

      if (index === 0 || logic === "and") {
        filtered = filtered.filter((row) =>
          filterRow(row, field, value, operator)
        );
      } else if (logic === "or") {
        const additionalRows = flattenedRows.filter((row) =>
          filterRow(row, field, value, operator)
        );
        filtered = [...new Set([...filtered, ...additionalRows])];
      }
    });
    setFilteredRows(filtered);
  }, [flattenedRows]);

  const handleClick = useCallback((event: any) => {
    event.stopPropagation();
    event.preventDefault();

    const existingFilterForm = document.querySelector(".custom-filter-form");
    if (existingFilterForm) {
      existingFilterForm.remove();
      return;
    }

    const columnOptions = columns
      .map((col) => `<option value="${col.field}">${col.headerName}</option>`)
      .join("");

    const newFilterForm = createInitialFilterForm(
      columnOptions,
      filterIdCounter
    );
    $(".logo").append(newFilterForm);
    filterIdCounter.current++;

    $(".custom-add-button").on("click", () => {
      const newFilterId = filterIdCounter.current;
      const newFilterContent = createAdditionalFilterForm(
        columnOptions,
        newFilterId
      );
      $(".custom-filter-form").append(newFilterContent);
      filterIdCounter.current++;

      addCloseButtonEvent(newFilterId);
      addFilterChangeEvents();
    });

    $(".custom-close-all-button").on("click", () => {
      $(".custom-filter-form").remove();
      filtersRef.current = [];
      applyFilters();
    });

    addFilterChangeEvents();
  }, [columns]);

  const addCloseButtonEvent = (filterId: number) => {
    const closeButton = document.querySelector(
      `.custom-paper[data-filter-id="${filterId}"] .custom-close-filter-button`
    );

    if (closeButton) {
      closeButton.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();

        filtersRef.current = filtersRef.current.filter(
          (filter) => filter.id !== filterId
        );

        const paperElement = closeButton.closest(".custom-paper");
        if (paperElement) {
          paperElement.remove();
        }

        applyFilters();
      });
    }
  };

  const addFilterChangeEvents = () => {
    $(".custom-columns-select, .custom-operator-select, .custom-value-input, .custom-radio-label input")
      .off("input change")
      .on(
        "input change",
        debounce(function () {
          const filters: Filter[] = [];

          $(".custom-filter-form .custom-paper").each(function () {
            const filterId = $(this).data("filter-id");
            const column = $(this)
              .find(".custom-columns-select")
              .val() as string;
            const operator = $(this)
              .find(".custom-operator-select")
              .val() as string;
            const value = $(this).find(".custom-value-input").val() as string;
            const logic = $(this)
              .find(".custom-radio-label input:checked")
              .val() as string;

            filters.push({
              id: filterId,
              field: column,
              operator,
              value,
              logic,
            });
          });
          filtersRef.current = filters;
          applyFilters();
        }, 100)
      );
  };

  useEffect(() => {
    const addEventListener = () => {
      const filterButton = $('.css-1knaqv7-MuiButtonBase-root-MuiButton-root#\\:r8\\:');
      const customButton = $('.MuiDataGrid-menuIcon button');

      const handleCustomClick = () => {
        setTimeout(() => {
          const customSelector = $('li:nth-child(4)');
          customSelector.on('click', handleClick);
        }, 100);
      };

      if (filterButton.length > 0 && !filterButtonRef.current) {
        filterButton.on('click', handleClick);
        filterButtonRef.current = filterButton[0] as HTMLButtonElement;
      }

      if (customButton.length > 0) {
        customButton.on('click', handleCustomClick);
      }

      return () => {
        if (filterButtonRef.current) {
          $(filterButtonRef.current).off('click', handleClick);
          filterButtonRef.current = null;
        }
        if (customButton.length > 0) {
          customButton.off('click', handleCustomClick);
        }
      };
    };

    const timeoutId = setTimeout(addEventListener, 5);

    return () => {
      clearTimeout(timeoutId);
      addEventListener();
    };
  }, [columns, applyFilters, handleClick]);

  // State to manage the visibility of columns in the DataGrid.
  // Initial state can be set here to hide the TitleId column by default.
  const [columnVisibilityModel, setColumnVisibilityModel] =
    useState<GridColumnVisibilityModel>({
      // Example: TitleId: false
    });

  return (
    <div className="dataTable">
      <DataGrid
        columnVisibilityModel={columnVisibilityModel}
        onColumnVisibilityModelChange={(newModel) =>
          setColumnVisibilityModel(newModel)
        }
        rowHeight={30}
        className="dataGrid"
        rows={filteredRows}
        columns={columns}
        getRowId={(row) => row.PlayerId}
        paginationModel={paginationModel}
        onPaginationModelChange={setPaginationModel}
        slots={{ toolbar: GridToolbar }}
        slotProps={{
          toolbar: {
            showQuickFilter: true,
            quickFilterProps: { debounceMs: 500 },
          },
        }}
        checkboxSelection
      />
    </div>
  );
};

export default DataTable;
