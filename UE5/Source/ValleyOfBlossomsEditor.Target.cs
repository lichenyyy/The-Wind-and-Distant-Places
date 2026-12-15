using UnrealBuildTool;

public class ValleyOfBlossomsEditorTarget : TargetRules
{
    public ValleyOfBlossomsEditorTarget(TargetInfo target) : base(target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_5;
        ExtraModuleNames.Add("WindValley");
        ExtraModuleNames.Add("WindValleyEditor");
    }
}
