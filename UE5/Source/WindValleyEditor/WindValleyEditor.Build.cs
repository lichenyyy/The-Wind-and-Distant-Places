using UnrealBuildTool;

public class WindValleyEditor : ModuleRules
{
    public WindValleyEditor(ReadOnlyTargetRules target) : base(target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine" });
        PrivateDependencyModuleNames.AddRange(new[] { "UnrealEd", "MaterialEditor", "Landscape", "WindValley" });
    }
}
